/**
 * Append-only deal event log.
 *
 * Source of truth: Supabase `public.deal_events` when configured. In local development
 * (and tests) it falls back to a process file under os.tmpdir(), matching the existing
 * store conventions. Production without Supabase fails closed so the deals feed can
 * never silently claim an audit trail it does not have.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

export type DealEventType =
  | 'deal.created'
  | 'deal.qualified'
  | 'deal.status_changed'
  | 'deal.note_added'
  | 'deal.partner_assigned'
  | 'deal.value_updated'
  | 'deal.deleted'
  | 'deal.erasure_logged';

const VALID_TYPES: ReadonlySet<DealEventType> = new Set([
  'deal.created',
  'deal.qualified',
  'deal.status_changed',
  'deal.note_added',
  'deal.partner_assigned',
  'deal.value_updated',
  'deal.deleted',
  'deal.erasure_logged',
]);

export const REDACTION_REASON_CODES = [
  'RIGHT_TO_ERASURE',
  'DATA_RETENTION_EXPIRED',
  'CONSENT_WITHDRAWN',
  'DISPUTE_RESOLUTION',
  'LEGAL_COMPLIANCE',
] as const;

export type RedactionReasonCode = (typeof REDACTION_REASON_CODES)[number];

export function isValidRedactionReasonCode(value: unknown): value is RedactionReasonCode {
  return typeof value === 'string' && REDACTION_REASON_CODES.includes(value as RedactionReasonCode);
}

export interface DealEvent {
  id: string;
  rfqReference: string;
  type: DealEventType;
  actor: string;
  summary: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AppendDealEventInput {
  rfqReference: string;
  type: DealEventType;
  actor: string;
  summary: string;
  metadata?: Record<string, unknown>;
}

export const RFQ_REFERENCE_SAFE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;

export function isValidRfqReference(value: unknown): value is string {
  return typeof value === 'string' && RFQ_REFERENCE_SAFE_PATTERN.test(value);
}

const EVENTS_TMP_FILE = path.join(os.tmpdir(), 'samplinghub_deal_events.json');
const MAX_LOCAL_EVENTS = 500;

let memoryEvents: DealEvent[] = [];

function isSupabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function isProductionRuntime(): boolean {
  return (
    process.env.NODE_ENV === 'production' ||
    process.env.VERCEL_ENV === 'production' ||
    process.env.VERCEL === '1'
  );
}

function loadFromFile(): void {
  try {
    if (!fs.existsSync(EVENTS_TMP_FILE)) return;
    const parsed = JSON.parse(fs.readFileSync(EVENTS_TMP_FILE, 'utf8'));
    if (Array.isArray(parsed)) {
      memoryEvents = parsed.filter((event): event is DealEvent => Boolean(event?.id));
    }
  } catch {
    // Keep the in-memory list on malformed or unreadable files.
  }
}

function saveToFile(): void {
  try {
    fs.writeFileSync(EVENTS_TMP_FILE, JSON.stringify(memoryEvents, null, 2), 'utf8');
  } catch {
    // Non-fatal in restricted sandboxes.
  }
}

function supabaseHeaders(): Record<string, string> {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  };
}

function mapRow(row: any): DealEvent {
  return {
    id: String(row.id),
    rfqReference: String(row.rfq_reference),
    type: row.type as DealEventType,
    actor: String(row.actor || 'system'),
    summary: String(row.summary || ''),
    metadata: (row.metadata && typeof row.metadata === 'object' ? row.metadata : {}) as Record<
      string,
      unknown
    >,
    createdAt: String(row.created_at),
  };
}

function cleanText(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export function isDealEventStoreConfigured(): boolean {
  return isSupabaseConfigured() || !isProductionRuntime();
}

export async function appendDealEvent(input: AppendDealEventInput): Promise<DealEvent> {
  if (!isValidRfqReference(input?.rfqReference)) {
    throw new Error('EVENT_INVALID: malformed rfqReference');
  }
  const rfqReference = input.rfqReference;
  const actor = cleanText(input.actor, 128) || 'system';
  const summary = cleanText(input.summary, 500);

  if (!summary) throw new Error('EVENT_INVALID: missing summary');
  if (!VALID_TYPES.has(input.type)) throw new Error('EVENT_INVALID: unknown event type');

  const metadata =
    input.metadata && typeof input.metadata === 'object' && !Array.isArray(input.metadata)
      ? input.metadata
      : {};

  if (isSupabaseConfigured()) {
    const url = process.env.SUPABASE_URL;
    const res = await fetch(`${url}/rest/v1/deal_events`, {
      method: 'POST',
      headers: supabaseHeaders(),
      body: JSON.stringify({
        rfq_reference: rfqReference,
        type: input.type,
        actor,
        summary,
        metadata,
      }),
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => 'Unknown PostgREST error');
      console.error(`[DealEvents] Insert failed HTTP ${res.status}: ${errorText}`);
      throw new Error(`EVENT_STORAGE_ERROR: insert failed with status ${res.status}: ${errorText}`);
    }

    const rows = await res.json();
    const row = Array.isArray(rows) ? rows[0] : rows;
    if (!row) throw new Error('EVENT_STORAGE_ERROR: insert returned no row');
    return mapRow(row);
  }

  if (isProductionRuntime()) {
    throw new Error(
      'EVENT_STORAGE_UNCONFIGURED: Supabase is required to record the deal event log in production.'
    );
  }

  loadFromFile();
  const event: DealEvent = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    rfqReference,
    type: input.type,
    actor,
    summary,
    metadata,
    createdAt: new Date().toISOString(),
  };

  memoryEvents = [event, ...memoryEvents].slice(0, MAX_LOCAL_EVENTS);
  saveToFile();
  return event;
}

export interface ListDealEventsOptions {
  limit?: number;
  since?: string;
  type?: DealEventType;
  rfqReference?: string;
}

export async function listDealEvents(options: ListDealEventsOptions = {}): Promise<DealEvent[]> {
  const limit = Math.min(Math.max(Number(options.limit) || 50, 1), 100);
  const since = typeof options.since === 'string' ? options.since : undefined;
  if (options.rfqReference !== undefined && !isValidRfqReference(options.rfqReference)) {
    throw new Error('EVENT_INVALID: malformed rfqReference');
  }
  const rfqReference = options.rfqReference;
  const type = options.type;
  if (type !== undefined && !VALID_TYPES.has(type)) {
    throw new Error(`EVENT_INVALID: unknown event type filter ${String(type)}`);
  }

  if (isSupabaseConfigured()) {
    const params = new URLSearchParams({
      select: '*',
      order: 'created_at.desc',
      limit: String(limit),
    });
    if (rfqReference) params.set('rfq_reference', `eq.${rfqReference}`);
    if (type) params.set('type', `eq.${type}`);
    if (since) params.set('created_at', `gte.${since}`);

    const url = process.env.SUPABASE_URL;
    const res = await fetch(`${url}/rest/v1/deal_events?${params.toString()}`, {
      method: 'GET',
      headers: supabaseHeaders(),
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => 'Unknown PostgREST error');
      console.error(`[DealEvents] List failed HTTP ${res.status}: ${errorText}`);
      throw new Error(`EVENT_STORAGE_ERROR: list failed with status ${res.status}`);
    }

    const rows = await res.json();
    return (Array.isArray(rows) ? rows : []).map(mapRow);
  }

  if (isProductionRuntime()) {
    throw new Error('EVENT_STORAGE_UNCONFIGURED: Supabase is required to read deal events.');
  }

  loadFromFile();
  const sinceMs = since ? Date.parse(since) : Number.NaN;
  return memoryEvents
    .filter((event) => (rfqReference ? event.rfqReference === rfqReference : true))
    .filter((event) => (type ? event.type === type : true))
    .filter((event) => (Number.isFinite(sinceMs) ? Date.parse(event.createdAt) >= sinceMs : true))
    .slice(0, limit);
}

/**
 * Latest `deal.qualified` event per RFQ reference.
 *
 * Reads are chunked (25 references per query) and paginated so a busy global event
 * log can never push a deal's qualification out of the result window. The newest
 * qualification wins; `(created_at, id)` ordering breaks ties deterministically.
 */
const QUALIFICATION_CHUNK_SIZE = 25;
const QUALIFICATION_PAGE_SIZE = 100;
const QUALIFICATION_MAX_PAGES = 5;
const QUALIFICATION_MAX_REFERENCES = 500;

function encodeInList(values: string[]): string {
  const escaped = values.map((value) => `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`);
  return `(${escaped.join(',')})`;
}

async function fetchQualificationPage(references: string[], offset: number): Promise<DealEvent[]> {
  const url = process.env.SUPABASE_URL;
  if (!url) throw new Error('Missing SUPABASE_URL');

  const params = new URLSearchParams({
    select: '*',
    type: 'eq.deal.qualified',
    rfq_reference: `in.${encodeInList(references)}`,
    order: 'created_at.desc,id.desc',
    limit: String(QUALIFICATION_PAGE_SIZE),
    offset: String(offset),
  });

  const res = await fetch(`${url}/rest/v1/deal_events?${params.toString()}`, {
    method: 'GET',
    headers: supabaseHeaders(),
  });

  if (!res.ok) {
    const errorText = await res.text().catch(() => 'Unknown PostgREST error');
    console.error(`[DealEvents] Qualification query failed HTTP ${res.status}: ${errorText}`);
    throw new Error(`EVENT_STORAGE_ERROR: qualification query failed with status ${res.status}`);
  }

  const rows = await res.json();
  return (Array.isArray(rows) ? rows : []).map(mapRow);
}

async function fetchLatestQualification(reference: string): Promise<DealEvent | null> {
  const rows = await fetchQualificationPage([reference], 0);
  return rows.length > 0 ? rows[0] : null;
}

export async function listLatestQualifications(
  rfqReferences: string[]
): Promise<Map<string, DealEvent>> {
  const latest = new Map<string, DealEvent>();
  const unique = Array.from(
    new Set(
      (Array.isArray(rfqReferences) ? rfqReferences : []).filter(
        (reference): reference is string => isValidRfqReference(reference)
      )
    )
  ).slice(0, QUALIFICATION_MAX_REFERENCES);

  if (unique.length === 0) return latest;

  if (!isSupabaseConfigured()) {
    if (isProductionRuntime()) {
      throw new Error('EVENT_STORAGE_UNCONFIGURED: Supabase is required to read deal events.');
    }
    loadFromFile();
    const requested = new Set(unique);
    for (const event of memoryEvents) {
      if (event.type !== 'deal.qualified') continue;
      if (!requested.has(event.rfqReference)) continue;
      if (!latest.has(event.rfqReference)) latest.set(event.rfqReference, event);
    }
    return latest;
  }

  for (let start = 0; start < unique.length; start += QUALIFICATION_CHUNK_SIZE) {
    const chunk = unique.slice(start, start + QUALIFICATION_CHUNK_SIZE);
    const resolved = new Set<string>();

    for (let page = 0; page < QUALIFICATION_MAX_PAGES && resolved.size < chunk.length; page += 1) {
      const rows = await fetchQualificationPage(chunk, page * QUALIFICATION_PAGE_SIZE);

      for (const row of rows) {
        if (!chunk.includes(row.rfqReference)) continue;
        if (resolved.has(row.rfqReference)) continue;
        latest.set(row.rfqReference, row);
        resolved.add(row.rfqReference);
      }

      if (rows.length < QUALIFICATION_PAGE_SIZE) break;
    }

    // Bounded fallback for references the page cap could not resolve.
    for (const reference of chunk) {
      if (resolved.has(reference)) continue;
      try {
        const row = await fetchLatestQualification(reference);
        if (row) latest.set(reference, row);
      } catch (err: any) {
        console.warn('[DealEvents] Qualification fallback failed:', err?.message || err);
      }
    }
  }

  return latest;
}

export interface RedactDealEventsResult {
  rfqReference: string;
  redactedCount: number;
  redactedAt: string;
}

/**
 * Option A Personal Data Erasure:
 * Redacts personal data from retained event records for an RFQ reference.
 *
 * Replaces summary with a generic audit string, replaces actor email with
 * 'admin:redacted', and removes personal/domain metadata while preserving
 * non-personal audit fields (id, type, rfqReference, createdAt, tier/score).
 *
 * Invariant: Never alters 'deal.erasure_logged' audit records.
 * Idempotent: Preserves existing redactedAt timestamp across repeat calls.
 * Parity: Produces identical metadata structure in Supabase and local modes.
 */
let _testRedactionFailureHook: (() => string | null) | null = null;
export function __setTestRedactionFailureHook(hook: (() => string | null) | null): void {
  _testRedactionFailureHook = hook;
}

let _testAuditFailureHook: (() => string | null) | null = null;
export function __setTestAuditFailureHook(hook: (() => string | null) | null): void {
  _testAuditFailureHook = hook;
}

export async function redactDealEvents(
  rfqReference: string,
  reasonCode: string = 'RIGHT_TO_ERASURE'
): Promise<RedactDealEventsResult> {
  if (!isValidRfqReference(rfqReference)) {
    throw new Error('EVENT_INVALID: malformed rfqReference');
  }

  if (!isValidRedactionReasonCode(reasonCode)) {
    throw new Error(`EVENT_INVALID: invalid redaction reasonCode '${reasonCode}'`);
  }

  if (_testAuditFailureHook) {
    const forcedErr = _testAuditFailureHook();
    if (forcedErr) throw new Error(forcedErr);
  }

  if (_testRedactionFailureHook) {
    const forcedErr = _testRedactionFailureHook();
    if (forcedErr) throw new Error(forcedErr);
  }

  const redactedAt = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const url = process.env.SUPABASE_URL;
    // Fetch matching events to preserve existing tier/score and existing redactedAt
    const fetchRes = await fetch(
      `${url}/rest/v1/deal_events?rfq_reference=eq.${encodeURIComponent(rfqReference)}&type=neq.deal.erasure_logged`,
      {
        method: 'GET',
        headers: supabaseHeaders(),
      }
    );

    if (!fetchRes.ok) {
      const errorText = await fetchRes.text().catch(() => 'Unknown PostgREST error');
      console.error(`[DealEvents] Redaction lookup failed HTTP ${fetchRes.status}: ${errorText}`);
      throw new Error(`EVENT_STORAGE_ERROR: redaction lookup failed with status ${fetchRes.status}`);
    }

    const rows = await fetchRes.json();
    const eventRows = Array.isArray(rows) ? rows : [];
    let count = 0;
    let resolvedRedactedAt = redactedAt;

    for (const row of eventRows) {
      count += 1;
      const existingMeta = (row.metadata && typeof row.metadata === 'object' ? row.metadata : {}) as Record<string, unknown>;
      const eventRedactedAt =
        existingMeta.redacted && typeof existingMeta.redactedAt === 'string'
          ? (existingMeta.redactedAt as string)
          : redactedAt;
      if (existingMeta.redacted && typeof existingMeta.redactedAt === 'string') {
        resolvedRedactedAt = existingMeta.redactedAt as string;
      }
      const safeMetadata: Record<string, unknown> = {
        redacted: true,
        redactedAt: eventRedactedAt,
        reasonCode,
      };
      if (typeof existingMeta.tier === 'string') {
        safeMetadata.tier = existingMeta.tier;
      }
      if (typeof existingMeta.score === 'number') {
        safeMetadata.score = existingMeta.score;
      }

      const patchRes = await fetch(
        `${url}/rest/v1/deal_events?id=eq.${encodeURIComponent(row.id)}`,
        {
          method: 'PATCH',
          headers: supabaseHeaders(),
          body: JSON.stringify({
            summary: 'Redacted on data-erasure request',
            actor: 'admin:redacted',
            metadata: safeMetadata,
          }),
        }
      );

      if (!patchRes.ok) {
        const errorText = await patchRes.text().catch(() => 'Unknown PostgREST error');
        console.error(`[DealEvents] Row redaction failed HTTP ${patchRes.status}: ${errorText}`);
        throw new Error(`EVENT_STORAGE_ERROR: row redaction failed with status ${patchRes.status}`);
      }
    }

    return {
      rfqReference,
      redactedCount: count,
      redactedAt: resolvedRedactedAt,
    };
  }

  if (isProductionRuntime()) {
    throw new Error('EVENT_STORAGE_UNCONFIGURED: Supabase is required to redact deal events.');
  }

  loadFromFile();
  let count = 0;
  let resolvedRedactedAt = redactedAt;
  memoryEvents = memoryEvents.map((event) => {
    if (event.rfqReference === rfqReference && event.type !== 'deal.erasure_logged') {
      count += 1;
      const eventRedactedAt =
        event.metadata?.redacted && typeof event.metadata?.redactedAt === 'string'
          ? (event.metadata.redactedAt as string)
          : redactedAt;
      if (event.metadata?.redacted && typeof event.metadata?.redactedAt === 'string') {
        resolvedRedactedAt = event.metadata.redactedAt as string;
      }
      const safeMetadata: Record<string, unknown> = {
        redacted: true,
        redactedAt: eventRedactedAt,
        reasonCode,
      };
      if (typeof event.metadata?.tier === 'string') {
        safeMetadata.tier = event.metadata.tier;
      }
      if (typeof event.metadata?.score === 'number') {
        safeMetadata.score = event.metadata.score;
      }

      return {
        ...event,
        actor: 'admin:redacted',
        summary: 'Redacted on data-erasure request',
        metadata: safeMetadata,
      };
    }
    return event;
  });

  saveToFile();
  return {
    rfqReference,
    redactedCount: count,
    redactedAt: resolvedRedactedAt,
  };
}

export function getErasureAuditKeyVersion(): number {
  const envVal = process.env.ERASURE_AUDIT_KEY_VERSION;
  if (envVal && /^\d+$/.test(envVal.trim())) {
    const parsed = parseInt(envVal.trim(), 10);
    if (parsed > 0) return parsed;
  }
  return 1;
}

function getErasureAuditSecret(): string {
  const secret = process.env.ERASURE_AUDIT_SECRET || process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.trim().length < 32) {
    throw new Error(
      'CONFIGURATION_ERROR: ERASURE_AUDIT_SECRET (or ADMIN_SESSION_SECRET) must be set and at least 32 characters long'
    );
  }
  return secret.trim();
}

/**
 * Computes a keyed, peppered pseudonymous operator identifier.
 * Uses HMAC-SHA256 with a dedicated server-side secret (ERASURE_AUDIT_SECRET or ADMIN_SESSION_SECRET >= 32 chars)
 * to ensure attribution and non-repudiation while preventing dictionary or rainbow-table inversion attacks.
 * Fails closed if the secret is unconfigured or too short.
 */
export function computeAttributableOperatorId(adminEmail: string): string {
  if (!adminEmail || typeof adminEmail !== 'string') {
    throw new Error('INVALID_OPERATOR: admin email is required for attribution');
  }
  const secret = getErasureAuditSecret();
  const hmac = crypto
    .createHmac('sha256', secret)
    .update(adminEmail.toLowerCase().trim())
    .digest('hex')
    .slice(0, 16);
  return `admin:${hmac}`;
}

/**
 * Appends an attributable, non-PII erasure audit record.
 * Deduplicated & Concurrency-Safe: returns existing record if one was already written.
 * If concurrent requests race, handles partial unique index conflict (23505) by returning the winner.
 * Protected: this record is immutably preserved and excluded from ordinary redactions.
 */
export async function recordErasureAudit(
  rfqReference: string,
  reasonCode: RedactionReasonCode,
  operatorIdentifier: string,
  redactedEventsCount: number
): Promise<DealEvent> {
  if (!isValidRfqReference(rfqReference)) {
    throw new Error('EVENT_INVALID: malformed rfqReference');
  }
  if (!isValidRedactionReasonCode(reasonCode)) {
    throw new Error(`EVENT_INVALID: invalid redaction reasonCode '${reasonCode}'`);
  }

  if (_testAuditFailureHook) {
    const forcedErr = _testAuditFailureHook();
    if (forcedErr) throw new Error(forcedErr);
  }

  // Deduplication check: return existing audit record if one was already written
  if (isSupabaseConfigured()) {
    const url = process.env.SUPABASE_URL;
    try {
      const checkRes = await fetch(
        `${url}/rest/v1/deal_events?rfq_reference=eq.${encodeURIComponent(rfqReference)}&type=eq.deal.erasure_logged&select=*&limit=1`,
        { headers: supabaseHeaders() }
      );
      if (checkRes.ok) {
        const rows = await checkRes.json();
        const existing = Array.isArray(rows) ? rows[0] : rows;
        if (existing) {
          return mapRow(existing);
        }
      }
    } catch (err) {
      console.warn('[DealEvents] Erasure audit deduplication lookup failed:', err);
    }
  } else {
    loadFromFile();
    const existing = memoryEvents.find(
      (e) => e.rfqReference === rfqReference && e.type === 'deal.erasure_logged'
    );
    if (existing) {
      return existing;
    }
  }

  try {
    return await appendDealEvent({
      rfqReference,
      type: 'deal.erasure_logged',
      actor: operatorIdentifier,
      summary: `Erasure executed for RFQ ${rfqReference} (reason: ${reasonCode})`,
      metadata: {
        action: 'data_erasure',
        reasonCode,
        redactedEventsCount,
        rfqErased: true,
        keyVersion: getErasureAuditKeyVersion(),
        executedAt: new Date().toISOString(),
      },
    });
  } catch (err: any) {
    // Concurrency conflict recovery: handle unique constraint violation on uq_deal_events_erasure_audit_per_rfq
    if (
      isSupabaseConfigured() &&
      (err?.message?.includes('23505') ||
        err?.message?.includes('409') ||
        err?.message?.includes('duplicate key') ||
        err?.message?.includes('uq_deal_events_erasure_audit_per_rfq'))
    ) {
      const url = process.env.SUPABASE_URL;
      const checkRes = await fetch(
        `${url}/rest/v1/deal_events?rfq_reference=eq.${encodeURIComponent(rfqReference)}&type=eq.deal.erasure_logged&select=*&limit=1`,
        { headers: supabaseHeaders() }
      );
      if (checkRes.ok) {
        const rows = await checkRes.json();
        const existing = Array.isArray(rows) ? rows[0] : rows;
        if (existing) {
          return mapRow(existing);
        }
      }
    }
    throw err;
  }
}

/**
 * Test helper. Clears the local event log; never touches Supabase.
 */
export function resetDealEventsForTests(): void {
  memoryEvents = [];
  try {
    if (fs.existsSync(EVENTS_TMP_FILE)) fs.unlinkSync(EVENTS_TMP_FILE);
  } catch {
    // Best effort only.
  }
}
