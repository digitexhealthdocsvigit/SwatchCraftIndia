import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { applyCors, getSessionFromRequest, isTrustedOrigin } from '../../_lib/auth.js';
import {
  redactDealEvents,
  isValidRfqReference,
  isValidRedactionReasonCode,
  recordErasureAudit,
  computeAttributableOperatorId,
  REDACTION_REASON_CODES,
  type RedactionReasonCode,
} from '../../_lib/events.js';
import { retrieveAllRFQs, persistRFQErasure, eraseRFQAttachments, persistRFQUpdate } from '../../_lib/store.js';

interface RequestWithBody extends IncomingMessage {
  body?: any;
}

function parseJsonBody(req: IncomingMessage): Promise<any> {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        resolve({});
      }
    });
  });
}

/**
 * Admin endpoint for Option A Personal-Data Erasure (Redaction).
 *
 * Resumable multi-step workflow:
 * 1. Anonymises the primary RFQ record (names, emails, phones, specs, attachments; sets erasureStatus = 'pending_cleanup').
 * 2. Purges associated storage objects and drops attachment rows; failures keep rows for retry.
 * 3. Redacts associated historical deal_events (summaries, emails, personal metadata).
 * 4. Appends an immutable, non-PII attributable erasure audit record ('deal.erasure_logged').
 * 5. On complete success of all steps, updates RFQ erasureStatus to 'complete'.
 *
 * Strict, bounded allowlist of reason codes: free text is rejected.
 * Idempotent: repeated requests leave records safely redacted and retry incomplete cleanup steps.
 * Fail-closed: returns 503 if any step fails; never reports false success.
 */
export default async function handler(req: RequestWithBody, res: ServerResponse) {
  applyCors(req, res, 'POST, OPTIONS', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  // Reject cross-origin state-changing mutations
  if (!isTrustedOrigin(req)) {
    res.statusCode = 403;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Forbidden: untrusted origin' }));
    return;
  }

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const authResult = getSessionFromRequest(req);
  if (!authResult.valid) {
    res.statusCode = 401;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Unauthorized: Admin session required' }));
    return;
  }

  const payload = req.body || (await parseJsonBody(req));
  const { rfqReference, reasonCode } = payload;

  if (!isValidRfqReference(rfqReference)) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'Invalid or missing rfq reference',
        code: 'VALIDATION_INVALID_RFQ_REFERENCE',
      })
    );
    return;
  }

  if (!isValidRedactionReasonCode(reasonCode)) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'Invalid or missing redaction reason code',
        code: 'VALIDATION_INVALID_REASON_CODE',
        allowedCodes: REDACTION_REASON_CODES,
      })
    );
    return;
  }

  // Ensure target RFQ exists before executing erasure
  let existing;
  try {
    const rfqs = await retrieveAllRFQs();
    existing = rfqs.find((r) => r.id === rfqReference);
  } catch (err: any) {
    console.error('[POST /api/admin/events/redact] Lookup failed:', err?.message || err);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Storage unavailable', code: 'STORAGE_UNAVAILABLE' }));
    return;
  }

  if (!existing) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'RFQ not found', code: 'RFQ_NOT_FOUND' }));
    return;
  }

  // Stable, peppered HMAC operator identifier (does not expose personal admin email in audit log)
  let stableAdminId: string;
  try {
    const adminEmail = authResult.email || 'system';
    stableAdminId = computeAttributableOperatorId(adminEmail);
  } catch (err: any) {
    console.error('[POST /api/admin/events/redact] Attribution secret error:', err?.message || err);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(
      JSON.stringify({
        error: 'Service Unavailable: Attribution secret configuration error',
        code: 'CONFIGURATION_ERROR',
      })
    );
    return;
  }

  const stepResults = {
    rfqAnonymised: false,
    attachmentsCleaned: false,
    eventsRedacted: false,
    auditLogged: false,
    failures: [] as string[],
  };

  let rfqErased = null;
  let attCleanup = { removedCount: 0, storageObjectsRemoved: 0, failures: [] as string[] };
  let eventsResult = { rfqReference, redactedCount: 0, redactedAt: new Date().toISOString() };
  let auditRecord: any = null;

  // 1. Redact primary RFQ record (names, emails, phone nulled, specs, notes cleared)
  try {
    rfqErased = await persistRFQErasure(rfqReference, reasonCode as RedactionReasonCode);
    if (!rfqErased) {
      stepResults.failures.push('Primary RFQ anonymisation returned empty result');
    } else {
      stepResults.rfqAnonymised = true;
    }
  } catch (err: any) {
    stepResults.failures.push(`Primary RFQ anonymisation error: ${err?.message || err}`);
  }

  // 2. Clean up attachments (memory store, file, relational table, storage objects)
  try {
    attCleanup = await eraseRFQAttachments(rfqReference);
    if (attCleanup.failures.length > 0) {
      stepResults.failures.push(...attCleanup.failures);
    } else {
      stepResults.attachmentsCleaned = true;
    }
  } catch (err: any) {
    stepResults.failures.push(`Attachment cleanup error: ${err?.message || err}`);
  }

  // 3. Redact historical deal_events (summaries, metadata, note contents, skipping audit record)
  try {
    eventsResult = await redactDealEvents(rfqReference, reasonCode as RedactionReasonCode);
    stepResults.eventsRedacted = true;
  } catch (err: any) {
    stepResults.failures.push(`Event redaction error: ${err?.message || err}`);
  }

  // 4. Append/retrieve attributable erasure audit record (deduplicated)
  try {
    auditRecord = await recordErasureAudit(
      rfqReference,
      reasonCode as RedactionReasonCode,
      stableAdminId,
      eventsResult.redactedCount
    );
    stepResults.auditLogged = true;
  } catch (err: any) {
    stepResults.failures.push(`Audit record append error: ${err?.message || err}`);
  }

  const allSucceeded =
    stepResults.rfqAnonymised &&
    stepResults.attachmentsCleaned &&
    stepResults.eventsRedacted &&
    stepResults.auditLogged &&
    stepResults.failures.length === 0;

  let stampSuccessful = false;
  if (allSucceeded) {
    try {
      const updated = await persistRFQUpdate(rfqReference, { erasureStatus: 'complete' });
      if (updated && updated.erasureStatus === 'complete') {
        stampSuccessful = true;
      } else {
        stepResults.failures.push('Failed to stamp erasureStatus=complete: database update returned unverified record');
      }
    } catch (err: any) {
      stepResults.failures.push(`Failed to stamp erasureStatus=complete: ${err?.message || err}`);
    }
  }

  if (allSucceeded && stampSuccessful && stepResults.failures.length === 0) {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(
      JSON.stringify({
        success: true,
        status: 'complete',
        rfqReference,
        reasonCode,
        rfqErased: true,
        attachmentsRemoved: attCleanup.removedCount,
        storageObjectsRemoved: attCleanup.storageObjectsRemoved,
        eventsRedactedCount: eventsResult.redactedCount,
        auditEventId: auditRecord?.id,
        redactedAt: eventsResult.redactedAt,
        stepResults,
      })
    );
  } else {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(
      JSON.stringify({
        success: false,
        status: 'pending_cleanup',
        code: 'ERASURE_PARTIAL_FAILURE',
        error: 'Erasure incomplete: one or more cleanup steps failed. Safe to retry.',
        rfqReference,
        reasonCode,
        stepResults,
      })
    );
  }
}
