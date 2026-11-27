/**
 * Deals Erasure Cleanup Recovery Service.
 *
 * Implements the durable consumer for RFQs with `erasure_status = 'pending_cleanup'`.
 *
 * Architectural Guarantees:
 * 1. Safe, idempotent retry of incomplete personal-data erasures (Option A).
 * 2. Cross-instance distributed concurrency locking via database leases (claimRFQForCleanup).
 * 3. Proactive heartbeat lease renewal (renewRFQClaim) preventing duplicate processing during long operations.
 * 4. Stale-worker fencing on destructive actions and final completion.
 * 5. Bounded batch size (max 25) with wall-clock execution budget preventing serverless timeouts.
 * 6. Zero exposure of personal data or attachment filenames in queries, logs, or results.
 * 7. Strict transition to 'complete' ONLY when primary RFQ, attachments, events, and audit succeed.
 * 8. Preserves verified erasure reason codes and rejects unverified synthetic defaults.
 * 9. Fails closed and surfaces database outages (503 STORAGE_UNAVAILABLE) instead of masking as empty.
 * 10. Accurate accounting: infrastructure/claim errors count as failures, not contentious skips.
 */

import {
  retrieveAllRFQs,
  persistRFQErasure,
  eraseRFQAttachments,
  persistRFQUpdate,
  isSupabaseConfigured,
  getAllRFQs,
  claimRFQForCleanup,
  renewRFQClaim,
  releaseRFQClaim,
  completeRFQClaim,
} from './store.js';
import {
  computeAttributableOperatorId,
  redactDealEvents,
  recordErasureAudit,
  listDealEvents,
  isValidRedactionReasonCode,
  type RedactionReasonCode,
} from './events.js';

export interface PendingErasureItem {
  rfqReference: string;
  erasedAt?: string;
  erasureStatus: string;
}

export interface SingleErasureRetryResult {
  rfqReference: string;
  success: boolean;
  status: 'complete' | 'pending_cleanup';
  skipped?: boolean;
  attachmentsRemoved?: number;
  storageObjectsRemoved?: number;
  eventsRedactedCount?: number;
  auditEventId?: string;
  errors?: string[];
}

export const MAX_CLEANUP_EXECUTION_MS = 25000;
export const DEFAULT_CLEANUP_EXECUTION_MS = 25000;

export interface PendingErasureProcessResult {
  totalPending: number;
  batchSize: number;
  maxExecutionMs: number;
  processed: number;
  succeeded: number;
  failed: number;
  skipped: number;
  remaining: number;
  budgetExhausted: boolean;
  results: SingleErasureRetryResult[];
}

const activeErasureLocks = new Set<string>();

export function isErasureLocked(rfqReference: string): boolean {
  return activeErasureLocks.has(rfqReference);
}

export function __resetErasureLocksForTests(): void {
  activeErasureLocks.clear();
}

/**
 * Discovers RFQs currently in 'pending_cleanup' status.
 * Selects strictly non-PII operational fields: reference_id, erased_at, erasure_status.
 * Throws STORAGE_UNAVAILABLE on Supabase/network failures to prevent masking outages as empty results.
 */
export async function getPendingErasureRFQs(limit: number = 50): Promise<PendingErasureItem[]> {
  if (typeof limit !== 'number' || !Number.isInteger(limit) || limit <= 0) {
    throw new Error('INVALID_PARAMETER: limit must be a positive integer');
  }
  const boundedLimit = Math.max(1, Math.min(limit, 100));

  if (isSupabaseConfigured()) {
    const url = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
    try {
      const res = await fetch(
        `${url}/rest/v1/rfqs?is_erased=eq.true&erasure_status=eq.pending_cleanup&select=reference_id,erased_at,erasure_status&order=created_at.asc&limit=${boundedLimit}`,
        {
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            'Content-Type': 'application/json',
          },
        }
      );
      if (res.ok) {
        const rows = await res.json();
        return (rows || []).map((r: any) => ({
          rfqReference: r.reference_id,
          erasedAt: r.erased_at || undefined,
          erasureStatus: r.erasure_status || 'pending_cleanup',
        }));
      }
      console.error(`[deals-cleanup] Supabase pending discovery returned HTTP ${res.status}`);
      throw new Error(`STORAGE_UNAVAILABLE: Failed to discover pending cleanup RFQs (status ${res.status})`);
    } catch (err: any) {
      if (err?.message?.includes('STORAGE_UNAVAILABLE:')) {
        throw err;
      }
      console.error('[deals-cleanup] Supabase pending discovery error:', err?.message || err);
      throw new Error(`STORAGE_UNAVAILABLE: Database connection failed during pending discovery: ${err?.message || err}`);
    }
  }

  const rfqs = getAllRFQs();
  return rfqs
    .filter((r) => r.isErased && r.erasureStatus === 'pending_cleanup')
    .slice(0, boundedLimit)
    .map((r) => ({
      rfqReference: r.id,
      erasedAt: r.erasedAt,
      erasureStatus: r.erasureStatus || 'pending_cleanup',
    }));
}

/**
 * Counts total RFQs currently remaining in 'pending_cleanup' status.
 * Uses exact PostgREST Content-Range count when Supabase is configured,
 * falling back cleanly if count header is unavailable.
 */
export async function countPendingErasureRFQs(fallbackCount?: number): Promise<number> {
  if (isSupabaseConfigured()) {
    const url = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
    try {
      const res = await fetch(
        `${url}/rest/v1/rfqs?is_erased=eq.true&erasure_status=eq.pending_cleanup&select=reference_id`,
        {
          method: 'GET',
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            'Content-Type': 'application/json',
            Prefer: 'count=exact',
            Range: '0-0',
          },
        }
      );
      if (res.ok) {
        const contentRange = res.headers?.get ? res.headers.get('content-range') : null;
        if (contentRange) {
          const match = contentRange.match(/\/(\d+)$/);
          if (match) {
            return parseInt(match[1], 10);
          }
        }
        const rows = await res.json().catch(() => null);
        if (Array.isArray(rows)) {
          return fallbackCount !== undefined ? Math.max(rows.length, fallbackCount) : rows.length;
        }
      }
    } catch {
      // Fall through to fallback count
    }
    return fallbackCount ?? 0;
  }

  return getAllRFQs().filter((r) => r.isErased && r.erasureStatus === 'pending_cleanup').length;
}

/**
 * Retries all incomplete erasure steps for a single RFQ.
 * Thread-safe with in-process mutex, distributed database lease, per-attachment
 * mid-deletion heartbeat renewals, transient-error claim release, and stale-worker fencing.
 */
export async function retryPendingErasure(
  rfqReference: string,
  operatorEmail: string = 'admin:recovery',
  workerId?: string,
  deadlineMs?: number
): Promise<SingleErasureRetryResult> {
  const effectiveWorkerId =
    workerId ||
    `worker-${process.pid || 1}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  // 1. In-process mutex check and acquire synchronously
  if (activeErasureLocks.has(rfqReference)) {
    return {
      rfqReference,
      success: false,
      status: 'pending_cleanup',
      skipped: true,
      errors: ['Concurrent lock active: RFQ is currently being processed by another worker in this process'],
    };
  }

  activeErasureLocks.add(rfqReference);

  try {
    // 2. Distributed database lease acquisition
    let claimedRfq;
    try {
      claimedRfq = await claimRFQForCleanup(rfqReference, effectiveWorkerId);
    } catch (err: any) {
      return {
        rfqReference,
        success: false,
        status: 'pending_cleanup',
        skipped: false, // Infrastructure failure: not a contentious skip
        errors: [`Database claim error: ${err?.message || err}`],
      };
    }

    if (!claimedRfq) {
      return {
        rfqReference,
        success: false,
        status: 'pending_cleanup',
        skipped: true, // Genuinely held claim by another worker
        errors: ['Concurrent lock active: RFQ is currently claimed by another instance or not pending cleanup'],
      };
    }

    // Helper to perform heartbeat lease renewal and fence against superseded workers.
    // On transient network/5xx renewal errors, releases our owner-fenced claim cleanly
    // instead of leaving the RFQ locked until TTL expiry (Prompt 55 P2-3).
    const failures: string[] = [];
    const checkAndRenewLease = async (stage: string): Promise<boolean> => {
      try {
        const renewed = await renewRFQClaim(rfqReference, effectiveWorkerId);
        if (!renewed) {
          failures.push(`Lease expired or superseded before ${stage}: stopping destructive operations to prevent split-brain execution`);
          return false;
        }
        return true;
      } catch (renewErr: any) {
        failures.push(`Lease heartbeat renewal failed before ${stage}: ${renewErr?.message || renewErr}`);
        try {
          await releaseRFQClaim(rfqReference, effectiveWorkerId);
        } catch {
          // Best-effort owner-fenced release on transient renewal failure
        }
        return false;
      }
    };

    const isDeadlineExceeded = (): boolean =>
      deadlineMs !== undefined && Date.now() >= deadlineMs;

    // 3. Reason code discovery:
    // Check RFQ's preserved erasureReason first, then check existing audit event
    let reasonCode: RedactionReasonCode | undefined;
    if (claimedRfq.erasureReason && isValidRedactionReasonCode(claimedRfq.erasureReason)) {
      reasonCode = claimedRfq.erasureReason;
    } else {
      try {
        const events = await listDealEvents({
          rfqReference,
          type: 'deal.erasure_logged',
          limit: 1,
        });
        const auditMeta = events[0]?.metadata;
        if (
          auditMeta &&
          typeof auditMeta === 'object' &&
          isValidRedactionReasonCode((auditMeta as any).reasonCode)
        ) {
          reasonCode = (auditMeta as any).reasonCode as RedactionReasonCode;
        }
      } catch (evErr) {
        console.warn('[deals-cleanup] Failed to lookup existing audit event for reason code:', evErr);
      }
    }

    if (!reasonCode) {
      // Prompt 51/52/54 rule: Never invent 'DATA_RETENTION_EXPIRED'. Fail safely and keep pending.
      await releaseRFQClaim(rfqReference, effectiveWorkerId);
      return {
        rfqReference,
        success: false,
        status: 'pending_cleanup',
        errors: [`Missing erasure reason: original reason code cannot be recovered for RFQ '${rfqReference}'`],
      };
    }

    let stableAdminId: string;
    try {
      stableAdminId = computeAttributableOperatorId(operatorEmail);
    } catch (authErr: any) {
      await releaseRFQClaim(rfqReference, effectiveWorkerId);
      return {
        rfqReference,
        success: false,
        status: 'pending_cleanup',
        errors: [`Attribution error: ${authErr?.message || authErr}`],
      };
    }

    // Step A: Re-verify primary RFQ anonymisation with verified reasonCode
    if (isDeadlineExceeded()) {
      failures.push('Execution deadline reached before primary RFQ anonymisation');
    } else {
      try {
        const rfqErased = await persistRFQErasure(rfqReference, reasonCode);
        if (!rfqErased) failures.push('Primary RFQ anonymisation returned empty result');
      } catch (err: any) {
        failures.push(`Primary RFQ anonymisation error: ${err?.message || err}`);
      }
    }

    // Heartbeat renewal before destructive Step B (attachment cleanup)
    if (failures.length === 0) {
      if (isDeadlineExceeded()) {
        failures.push('Execution deadline reached before attachment cleanup');
      } else {
        const leaseOk = await checkAndRenewLease('attachment cleanup');
        if (!leaseOk) {
          return {
            rfqReference,
            success: false,
            status: 'pending_cleanup',
            errors: failures,
          };
        }
      }
    }

    // Step B: Purge storage objects & drop database attachment rows with per-attachment
    // mid-deletion lease renewal (Prompt 55 P1-2) and wall-clock deadline enforcement
    let attCleanup = { removedCount: 0, storageObjectsRemoved: 0, failures: [] as string[] };
    if (failures.length === 0) {
      try {
        attCleanup = await eraseRFQAttachments(rfqReference, {
          onBeforeAttachmentDelete: async (_storagePath, index, total) => {
            return await checkAndRenewLease(`attachment storage deletion (${index + 1}/${total})`);
          },
          deadlineMs,
        });
        if (attCleanup.failures.length > 0) {
          failures.push(...attCleanup.failures);
        }
      } catch (err: any) {
        failures.push(`Attachment cleanup error: ${err?.message || err}`);
      }
    }

    // Heartbeat renewal before Step C & D (event redaction and audit)
    if (failures.length === 0) {
      if (isDeadlineExceeded()) {
        failures.push('Execution deadline reached before event redaction and audit');
      } else {
        const leaseOk = await checkAndRenewLease('event redaction and audit');
        if (!leaseOk) {
          return {
            rfqReference,
            success: false,
            status: 'pending_cleanup',
            errors: failures,
          };
        }
      }
    }

    // Step C: Redact historical deal_events
    let eventsResult = { rfqReference, redactedCount: 0, redactedAt: new Date().toISOString() };
    if (failures.length === 0) {
      try {
        eventsResult = await redactDealEvents(rfqReference, reasonCode);
      } catch (err: any) {
        failures.push(`Event redaction error: ${err?.message || err}`);
      }
    }

    // Step D: Ensure attributable erasure audit record is logged
    let auditRecord: any = null;
    if (failures.length === 0) {
      try {
        auditRecord = await recordErasureAudit(
          rfqReference,
          reasonCode,
          stableAdminId,
          eventsResult.redactedCount
        );
      } catch (err: any) {
        failures.push(`Audit record append error: ${err?.message || err}`);
      }
    }

    // Step E: If all succeeded, atomically mark complete and release lease (owner-fenced)
    if (failures.length === 0) {
      try {
        const completedRfq = await completeRFQClaim(rfqReference, effectiveWorkerId);
        if (completedRfq && completedRfq.erasureStatus === 'complete') {
          return {
            rfqReference,
            success: true,
            status: 'complete',
            attachmentsRemoved: attCleanup.removedCount,
            storageObjectsRemoved: attCleanup.storageObjectsRemoved,
            eventsRedactedCount: eventsResult.redactedCount,
            auditEventId: auditRecord?.id,
          };
        } else {
          failures.push('Failed to complete RFQ claim: lease expired or claim lost to another worker');
        }
      } catch (err: any) {
        failures.push(`Failed to stamp erasureStatus=complete: ${err?.message || err}`);
      }
    }

    // Release claim on failure so it can be retried later (fenced by workerId)
    try {
      await releaseRFQClaim(rfqReference, effectiveWorkerId);
    } catch {
      // Non-fatal if release fails
    }

    return {
      rfqReference,
      success: false,
      status: 'pending_cleanup',
      errors: failures,
    };
  } finally {
    activeErasureLocks.delete(rfqReference);
  }
}

/**
 * Discovers and processes pending cleanup items up to the bounded batch size,
 * bounded by a server-clamped wall-clock execution deadline, and returns the
 * exact remaining eligible backlog count.
 */
export async function processPendingErasures(
  options: {
    batchSize?: number;
    operatorEmail?: string;
    workerId?: string;
    maxExecutionMs?: number;
  } = {}
): Promise<PendingErasureProcessResult> {
  if (options.batchSize !== undefined) {
    if (
      typeof options.batchSize !== 'number' ||
      !Number.isInteger(options.batchSize) ||
      options.batchSize <= 0
    ) {
      throw new Error('INVALID_PARAMETER: batchSize must be a positive integer');
    }
  }
  if (options.maxExecutionMs !== undefined) {
    if (
      typeof options.maxExecutionMs !== 'number' ||
      !Number.isFinite(options.maxExecutionMs) ||
      options.maxExecutionMs <= 0
    ) {
      throw new Error('INVALID_PARAMETER: maxExecutionMs must be a positive number');
    }
  }

  const batchSize = Math.max(1, Math.min(options.batchSize || 10, 25));
  const maxExecutionMs = Math.min(
    options.maxExecutionMs ?? DEFAULT_CLEANUP_EXECUTION_MS,
    MAX_CLEANUP_EXECUTION_MS
  );
  const operatorEmail = options.operatorEmail || 'admin:recovery';
  const startTime = Date.now();
  const deadlineMs = startTime + maxExecutionMs;

  const pendingList = await getPendingErasureRFQs(batchSize);
  const results: SingleErasureRetryResult[] = [];
  let budgetExhausted = false;

  for (const item of pendingList) {
    if (Date.now() >= deadlineMs) {
      // Wall-clock budget exhausted: stop starting new items to avoid serverless timeout
      budgetExhausted = true;
      break;
    }
    const outcome = await retryPendingErasure(
      item.rfqReference,
      operatorEmail,
      options.workerId,
      deadlineMs
    );
    results.push(outcome);
    if (Date.now() >= deadlineMs && results.length < pendingList.length) {
      budgetExhausted = true;
      break;
    }
  }

  const succeeded = results.filter((r) => r.success).length;
  const failed = results.filter((r) => !r.success && !r.skipped).length;
  const skipped = results.filter((r) => r.skipped).length;
  const remaining = await countPendingErasureRFQs(Math.max(0, pendingList.length - succeeded));

  return {
    totalPending: pendingList.length,
    batchSize,
    maxExecutionMs,
    processed: results.length,
    succeeded,
    failed,
    skipped,
    remaining,
    budgetExhausted,
    results,
  };
}
