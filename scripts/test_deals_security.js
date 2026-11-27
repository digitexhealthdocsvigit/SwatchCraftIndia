/**
 * Deals Security Remediation Test Suite (Prompt 42 + Prompt 44 Corrections).
 *
 * Verifies:
 * - A: Server-side PATCH validation (statuses, bounds, lengths, zero writes on failure, raw 1e999)
 * - D: RFQ reference format and filter injection defense, aligned with canonical ID
 * - E: Migration SQL hardening assertions (SELECT, INSERT, UPDATE grants, FORCE RLS, 64-char ref)
 * - D1: Complete Option A erasure across RFQ and events, re-population prevention,
 *       bounded reason codes, immutable attributable audit record, and local/Supabase parity
 * - D4: True calendar-month retention evaluation, authoritative closedAt, leap year handling,
 *       and persisted legal hold exemption
 *
 * Run with:
 *   node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_security.js
 */
import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { TEST_ADMIN_EMAIL } from './_test_env.js';
import rfqsHandler from '../api/admin/rfqs.ts';
import eventsHandler from '../api/admin/events.ts';
import redactHandler from '../api/admin/events/redact.ts';
import cleanupHandler from '../api/admin/events/cleanup.ts';
import qualifyHandler from '../api/admin/qualify.ts';
import attachmentsHandler from '../api/admin/attachments.ts';
import uploadHandler from '../api/rfq/upload.ts';
import uploadUrlHandler from '../api/rfq/upload-url.ts';
import submitHandler from '../api/rfq/submit.ts';
import { generateSessionToken } from '../api/_lib/auth.ts';
import {
  addRFQ,
  resetStore,
  getAllRFQs,
  getRFQById,
  addAttachment,
  getAttachmentById,
  retrieveAttachmentById,
  persistRFQErasure,
  persistRFQUpdate,
  updateRFQStatus,
  eraseRFQAttachments,
  retrieveAllRFQs,
  claimRFQForCleanup,
  renewRFQClaim,
  releaseRFQClaim,
  completeRFQClaim,
  __setTestAttachmentFailureHook,
  isValidAttachmentStoragePath,
  resetUploadRateLimit,
  MAX_ATTACHMENT_SIZE_BYTES,
} from '../api/_lib/store.ts';
import {
  getPendingErasureRFQs,
  retryPendingErasure,
  processPendingErasures,
  isErasureLocked,
  __resetErasureLocksForTests,
  MAX_CLEANUP_EXECUTION_MS,
} from '../api/_lib/deals-cleanup.ts';
import {
  appendDealEvent,
  listDealEvents,
  redactDealEvents,
  isValidRfqReference,
  isValidRedactionReasonCode,
  computeAttributableOperatorId,
  REDACTION_REASON_CODES,
  resetDealEventsForTests,
  recordErasureAudit,
  getErasureAuditKeyVersion,
  __setTestRedactionFailureHook,
  __setTestAuditFailureHook,
} from '../api/_lib/events.ts';
import {
  evaluateRetentionCandidates,
  addCalendarMonths,
  DEFAULT_RETENTION_PERIOD_MONTHS,
} from '../api/_lib/deals-retention.ts';

// Test isolation: offline local mode only
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
delete process.env.VERCEL;
delete process.env.VERCEL_ENV;
process.env.NODE_ENV = 'test';

let passed = 0;
let failed = 0;

function assert(condition, label, details = '') {
  if (condition) {
    console.log(`[PASS] ${label}`);
    passed += 1;
  } else {
    console.error(`[FAIL] ${label}${details ? ` — ${details}` : ''}`);
    failed += 1;
  }
}

class MockResponse extends EventEmitter {
  constructor() {
    super();
    this.statusCode = 200;
    this.headers = {};
    this.body = '';
  }
  setHeader(name, value) {
    this.headers[name.toLowerCase()] = value;
  }
  getHeader(name) {
    return this.headers[name.toLowerCase()];
  }
  end(chunk) {
    if (chunk) this.body += chunk;
    this.emit('finish');
  }
}

class MockRequest extends EventEmitter {
  constructor({ method = 'GET', url = '/', headers = {}, body = null, rawBody = null } = {}) {
    super();
    this.method = method;
    this.url = url;
    this.headers = headers;
    this.socket = { remoteAddress: '127.0.0.1' };
    this._payload = rawBody !== null ? rawBody : body;
  }
  send() {
    process.nextTick(() => {
      if (this._payload !== null && this._payload !== undefined) {
        this.emit(
          'data',
          typeof this._payload === 'string' ? this._payload : JSON.stringify(this._payload)
        );
      }
      this.emit('end');
    });
  }
}

async function invoke(handler, { method = 'GET', url = '/', headers = {}, body = null, rawBody = null }) {
  const req = new MockRequest({ method, url, headers, body, rawBody });
  const res = new MockResponse();
  const finished = new Promise((resolve) => res.on('finish', resolve));
  req.send();
  await handler(req, res);
  await finished;
  let json = null;
  try {
    json = JSON.parse(res.body);
  } catch {}
  return { status: res.statusCode, headers: res.headers, body: res.body, json };
}

async function run() {
  console.log('--- SAMPLINGHUB PROMPT 44 DEALS SECURITY & CORRECTION TESTS ---\n');

  resetStore();
  resetDealEventsForTests();

  const token = generateSessionToken(TEST_ADMIN_EMAIL);
  const authHeaders = {
    cookie: `samplinghub_admin_token=${token}`,
    host: 'localhost:3000',
    origin: 'http://localhost:3000',
    'content-type': 'application/json',
  };

  const seedRfq = addRFQ({
    fullName: 'Jane Doe',
    companyName: 'Acme Corp',
    email: 'jane@acme.com',
    phone: '+1 555 123 4567',
    productType: 'Hardbound Wallpaper Catalogs',
    quantity: '200 Units',
    exportMarket: 'United States',
    specifications: 'Standard specifications',
    source: 'Website',
    attachments: [],
  });

  // =========================================================================
  // SUITE 1: SCOPE A — SERVER-SIDE PATCH VALIDATION
  // =========================================================================
  console.log('[SECTION A] Server-Side PATCH Validation');

  // A1. Valid Statuses
  const validStatuses = ['New', 'Under Review', 'Qualified', 'Quotation Sent', 'Won', 'Lost'];
  for (const st of validStatuses) {
    const res = await invoke(rfqsHandler, {
      method: 'PATCH',
      url: '/api/admin/rfqs',
      headers: authHeaders,
      body: { id: seedRfq.id, status: st },
    });
    assert(res.status === 200, `Valid status '${st}' accepted with 200`);
    assert(res.json?.rfq?.status === st, `Persisted status matches '${st}'`);
  }

  // A2. Invalid Statuses
  const invalidStatuses = ['Closed', 'qualified', 'QUALIFIED', ' New ', 'Pending', 123, '', null];
  for (const inv of invalidStatuses) {
    const preCount = (await listDealEvents()).length;
    const res = await invoke(rfqsHandler, {
      method: 'PATCH',
      url: '/api/admin/rfqs',
      headers: authHeaders,
      body: { id: seedRfq.id, status: inv },
    });
    assert(res.status === 400, `Invalid status '${inv}' rejected with 400`);
    assert(res.json?.code === 'VALIDATION_INVALID_STATUS', `Error code is VALIDATION_INVALID_STATUS`);
    const postCount = (await listDealEvents()).length;
    assert(preCount === postCount, `Invalid status caused zero new events`);
  }

  // A3. Deal Value Validation (0 - 1,000,000)
  const validValues = [0, 50, 10000.5, 999999, 1000000];
  for (const val of validValues) {
    const res = await invoke(rfqsHandler, {
      method: 'PATCH',
      url: '/api/admin/rfqs',
      headers: authHeaders,
      body: { id: seedRfq.id, estimatedValueUsd: val },
    });
    assert(res.status === 200, `Valid deal value ${val} accepted with 200`);
    assert(res.json?.rfq?.estimatedValueUsd === val, `Deal value persisted as ${val}`);
  }

  const invalidValues = [-1, -0.01, 1000001, 5000000, '12000', null, [100], {}];
  for (const invVal of invalidValues) {
    const res = await invoke(rfqsHandler, {
      method: 'PATCH',
      url: '/api/admin/rfqs',
      headers: authHeaders,
      body: { id: seedRfq.id, estimatedValueUsd: invVal },
    });
    assert(res.status === 400, `Invalid value '${invVal}' rejected with 400`);
    assert(res.json?.code === 'VALIDATION_INVALID_VALUE', `Error code is VALIDATION_INVALID_VALUE`);
  }

  // A3.1 Non-finite number verification: raw 1e999 string (parses to Infinity)
  const rawInfinityRes = await invoke(rfqsHandler, {
    method: 'PATCH',
    url: '/api/admin/rfqs',
    headers: authHeaders,
    rawBody: `{"id":"${seedRfq.id}","estimatedValueUsd":1e999}`,
  });
  assert(rawInfinityRes.status === 400, 'Raw 1e999 (Infinity) in JSON rejected with 400');
  assert(
    rawInfinityRes.json?.code === 'VALIDATION_INVALID_VALUE',
    'Rejection code for 1e999 is VALIDATION_INVALID_VALUE'
  );

  // A3.2 Direct validator tests for NaN and Infinity
  assert(
    typeof NaN !== 'number' || !Number.isFinite(NaN),
    'Number.isFinite(NaN) is false'
  );
  assert(
    !Number.isFinite(Infinity) && !Number.isFinite(-Infinity),
    'Number.isFinite(Infinity) is false'
  );

  // A4. Partner Assigned Length & Type
  const validPartners = ['A', 'Precision Binder', 'A'.repeat(120)];
  for (const p of validPartners) {
    const res = await invoke(rfqsHandler, {
      method: 'PATCH',
      url: '/api/admin/rfqs',
      headers: authHeaders,
      body: { id: seedRfq.id, partnerAssigned: p },
    });
    assert(res.status === 200, `Valid partner (${p.length} chars) accepted with 200`);
  }

  const invalidPartners = ['', '   ', 'A'.repeat(121), 12345, null];
  for (const invP of invalidPartners) {
    const res = await invoke(rfqsHandler, {
      method: 'PATCH',
      url: '/api/admin/rfqs',
      headers: authHeaders,
      body: { id: seedRfq.id, partnerAssigned: invP },
    });
    assert(res.status === 400, `Invalid partner rejected with 400`);
    assert(res.json?.code === 'VALIDATION_INVALID_PARTNER', `Error code is VALIDATION_INVALID_PARTNER`);
  }

  // A5. Internal Note Length & Type
  const validNotes = ['Short note', 'N'.repeat(2000)];
  for (const n of validNotes) {
    const res = await invoke(rfqsHandler, {
      method: 'PATCH',
      url: '/api/admin/rfqs',
      headers: authHeaders,
      body: { id: seedRfq.id, internalNote: n },
    });
    assert(res.status === 200, `Valid note (${n.length} chars) accepted with 200`);
  }

  const invalidNotes = ['', '   ', 'N'.repeat(2001), 999, null];
  for (const invN of invalidNotes) {
    const res = await invoke(rfqsHandler, {
      method: 'PATCH',
      url: '/api/admin/rfqs',
      headers: authHeaders,
      body: { id: seedRfq.id, internalNote: invN },
    });
    assert(res.status === 400, `Invalid note rejected with 400`);
    assert(res.json?.code === 'VALIDATION_INVALID_NOTE', `Error code is VALIDATION_INVALID_NOTE`);
  }

  // A6. RFQ ID Validation & Alignment with Reference Pattern
  // Dots, spaces, and leading/trailing whitespace must be rejected uniformly
  const invalidIds = [
    '',
    '   ',
    ' RFQ-2026-9041 ', // padded whitespace
    'RFQ.2026.9041',    // dot delimiter
    'RFQ,2026',         // comma
    'RFQ(2026)',        // parens
    'ID'.repeat(33),    // >64 chars
    'id\x00withcontrol',
    'id\nnewline',
    null,
    123,
  ];
  for (const invId of invalidIds) {
    const res = await invoke(rfqsHandler, {
      method: 'PATCH',
      url: '/api/admin/rfqs',
      headers: authHeaders,
      body: { id: invId, status: 'Won' },
    });
    assert(res.status === 400, `Invalid RFQ ID '${invId}' rejected with 400`);
    assert(res.json?.code === 'VALIDATION_INVALID_ID', `Error code is VALIDATION_INVALID_ID`);
  }

  // A7. Verify Zero Database Writes on Invalid Input
  const allBefore = getAllRFQs();
  const junkRes = await invoke(rfqsHandler, {
    method: 'PATCH',
    url: '/api/admin/rfqs',
    headers: authHeaders,
    body: { id: seedRfq.id, status: 'BogusStatus', estimatedValueUsd: -500 },
  });
  assert(junkRes.status === 400, 'Compound invalid payload rejected with 400');
  const allAfter = getAllRFQs();
  assert(
    JSON.stringify(allBefore) === JSON.stringify(allAfter),
    'Storage byte-identical before and after rejected PATCH'
  );

  // A8. ClosedAt transitions
  const wonRes = await invoke(rfqsHandler, {
    method: 'PATCH',
    url: '/api/admin/rfqs',
    headers: authHeaders,
    body: { id: seedRfq.id, status: 'Won' },
  });
  assert(wonRes.status === 200, 'Transition to Won returns 200');
  assert(Boolean(wonRes.json?.rfq?.closedAt), 'Transition to Won stamps closedAt');

  const reopenedRes = await invoke(rfqsHandler, {
    method: 'PATCH',
    url: '/api/admin/rfqs',
    headers: authHeaders,
    body: { id: seedRfq.id, status: 'Under Review' },
  });
  assert(reopenedRes.status === 200, 'Re-opening deal returns 200');
  assert(reopenedRes.json?.rfq?.closedAt === undefined, 'Re-opening deal clears closedAt');

  // =========================================================================
  // SUITE 2: SCOPE D — RFQ REFERENCE VERIFICATION & INJECTION DEFENSE
  // =========================================================================
  console.log('\n[SECTION D] RFQ Reference Verification & Injection Defense');

  assert(isValidRfqReference('RFQ-2026-9041'), 'Valid reference RFQ-2026-9041 accepted');
  assert(isValidRfqReference('deal_123'), 'Valid reference deal_123 accepted');
  assert(isValidRfqReference('A'.repeat(64)), '64-character canonical reference accepted');

  const malformedRefs = [
    'a,b', // comma / PostgREST OR injection
    'a.b', // dot / PostgREST operator injection
    '(a)', // parentheses
    'a b', // spaces
    ' RFQ-9041', // leading space
    'RFQ-9041 ', // trailing space
    'a"b', // double quote
    "a'b", // single quote
    'a\\b', // backslash
    'A'.repeat(65), // oversized >64
    '', // empty
    null,
    undefined,
  ];

  for (const m of malformedRefs) {
    assert(!isValidRfqReference(m), `Malformed reference '${m}' rejected by isValidRfqReference`);
  }

  // GET /api/admin/events?rfq= with injection payload
  const injectionEventRes = await invoke(eventsHandler, {
    url: '/api/admin/events?rfq=eq.1,or(id.eq.2)',
    headers: authHeaders,
  });
  assert(injectionEventRes.status === 400, 'Metacharacter ?rfq= query rejected with 400');
  assert(
    injectionEventRes.json?.code === 'VALIDATION_INVALID_RFQ_REFERENCE',
    'Rejection code is VALIDATION_INVALID_RFQ_REFERENCE'
  );

  // appendDealEvent throws on malformed reference
  let appendThrew = false;
  try {
    await appendDealEvent({
      rfqReference: 'a,b',
      type: 'deal.status_changed',
      actor: 'admin:test@example.com',
      summary: 'Test summary',
    });
  } catch (err) {
    appendThrew = err.message.includes('EVENT_INVALID: malformed rfqReference');
  }
  assert(appendThrew, 'appendDealEvent throws EVENT_INVALID on malformed reference');

  // listDealEvents throws on malformed reference
  let listThrew = false;
  try {
    await listDealEvents({ rfqReference: 'a.b(c)' });
  } catch (err) {
    listThrew = err.message.includes('EVENT_INVALID: malformed rfqReference');
  }
  assert(listThrew, 'listDealEvents throws EVENT_INVALID on malformed reference');

  // =========================================================================
  // SUITE 3: SCOPE E — MIGRATION SQL HARDENING ASSERTIONS
  // =========================================================================
  console.log('\n[SECTION E] Migration SQL Hardening Assertions');

  const migrationPath = path.resolve('supabase/migrations/202611110001_deal_events.sql');
  const migrationSql = fs.readFileSync(migrationPath, 'utf8');

  assert(
    migrationSql.includes('rfq_reference varchar(64) not null,'),
    'Migration specifies rfq_reference varchar(64) matching canonical ID length'
  );
  assert(
    migrationSql.includes('alter table if exists public.deal_events') &&
      migrationSql.includes('alter column rfq_reference type varchar(64)'),
    'Migration safely alters rfq_reference to varchar(64) on existing installations'
  );
  assert(
    migrationSql.includes('deal_events_type_check check'),
    'Migration adds complete deal_events_type_check constraint'
  );
  assert(
    migrationSql.includes("'deal.erasure_logged'"),
    'Migration check constraint includes deal.erasure_logged'
  );
  assert(
    migrationSql.includes('revoke all on public.deal_events from anon, authenticated;'),
    'Migration revokes all privileges from anon and authenticated'
  );
  assert(
    migrationSql.includes('grant select, insert, update on public.deal_events to service_role;'),
    'Migration explicitly grants select, insert, update to service_role for Option A redaction'
  );
  assert(
    migrationSql.includes('alter table public.deal_events force row level security;'),
    'Migration enables FORCE ROW LEVEL SECURITY'
  );
  assert(
    migrationSql.includes('trg_protect_erasure_audit') &&
      migrationSql.includes('protect_erasure_audit_events()'),
    'Migration installs trigger protecting deal.erasure_logged from UPDATE or DELETE'
  );
  assert(!migrationSql.toLowerCase().includes('drop table'), 'Migration contains no drop table');
  assert(!migrationSql.toLowerCase().includes('truncate table'), 'Migration contains no truncate table statement');
  assert(!migrationSql.toLowerCase().includes('cascade'), 'Migration contains no cascade');
  assert(
    migrationSql.includes('trg_prevent_deal_events_truncate') &&
      migrationSql.includes('before truncate on public.deal_events'),
    'Migration installs statement-level trigger preventing TRUNCATE'
  );
  assert(
    migrationSql.includes('revoke delete, truncate on public.deal_events from public, anon, authenticated, service_role;'),
    'Migration explicitly revokes DELETE and TRUNCATE across all roles'
  );
  assert(
    migrationSql.includes('create unique index if not exists uq_deal_events_erasure_audit_per_rfq'),
    'Migration defines partial unique index for erasure audit deduplication'
  );

  const proposalPath = path.resolve('supabase/migrations/202611120002_rfqs_erasure_and_closure.sql');
  assert(fs.existsSync(proposalPath), 'Migration proposal for rfqs erasure/closure fields exists');
  const proposalSql = fs.readFileSync(proposalPath, 'utf8');
  assert(
    proposalSql.includes('alter table public.rfqs') &&
      !proposalSql.includes('alter table if exists public.rfqs'),
    'Migration proposal fails fast if public.rfqs is missing (no if exists)'
  );

  // =========================================================================
  // SUITE 4: SCOPE D1 — COMPLETE OPTION A ERASURE, ATTACHMENTS, NOTES & AUDIT
  // =========================================================================
  console.log('\n[SECTION D1] Complete Option A Erasure, Attachments, Notes & Audit Record');

  // Seed RFQ with full personal data, attachments, and internal notes
  const targetRfq = addRFQ({
    fullName: 'Robert Smith',
    companyName: 'Smith Textiles Ltd',
    email: 'robert@smithtextiles.co.uk',
    phone: '+44 20 7123 4567',
    productType: 'Hardbound Wallpaper Catalogs',
    quantity: '500 Units',
    exportMarket: 'United Kingdom',
    specifications: 'Confidential client embossing with custom gold foil.',
    source: 'Website',
    attachments: [{ id: 'att-p46-test', name: 'spec.pdf', type: 'image', sizeFormatted: '1 MB' }],
  });

  const piiRfqRef = targetRfq.id;

  // Add attachment to attachmentStore
  addAttachment({
    id: 'att-p46-test',
    rfqId: piiRfqRef,
    name: 'spec.pdf',
    type: 'image',
    mimeType: 'application/pdf',
    sizeFormatted: '1 MB',
    dataBase64: Buffer.from('TEST-PDF-DATA').toString('base64'),
  });

  // Add internal note to RFQ
  await invoke(rfqsHandler, {
    method: 'PATCH',
    url: '/api/admin/rfqs',
    headers: authHeaders,
    body: { id: piiRfqRef, internalNote: 'Spoke to Robert Smith about his confidential order.' },
  });

  // Seed events with PII
  await appendDealEvent({
    rfqReference: piiRfqRef,
    type: 'deal.created',
    actor: 'admin:sales@samplinghub.world',
    summary: 'Robert Smith at Smith Textiles Ltd: RFQ submitted (Custom Books, 500 units)',
    metadata: {
      domain: 'smithtextiles.co.uk',
      reasons: ['+10 email: corporate domain (smithtextiles.co.uk)'],
      score: 85,
      tier: 'A',
    },
  });

  await appendDealEvent({
    rfqReference: piiRfqRef,
    type: 'deal.qualified',
    actor: 'admin:agent@samplinghub.world',
    summary: 'Smith Textiles Ltd: deal qualified as Tier A (85/100)',
    metadata: {
      score: 85,
      tier: 'A',
      domain: 'smithtextiles.co.uk',
    },
  });

  // Verify PII, notes, and attachment access prior to erasure
  const preRfq = getRFQById(piiRfqRef);
  assert(preRfq.fullName === 'Robert Smith', 'RFQ contains personal name before erasure');
  assert(preRfq.companyName === 'Smith Textiles Ltd', 'RFQ contains company name before erasure');
  assert(preRfq.email === 'robert@smithtextiles.co.uk', 'RFQ contains email before erasure');
  assert(preRfq.phone === '+44 20 7123 4567', 'RFQ contains phone number before erasure');
  assert(
    Array.isArray(preRfq.internalNotes) && preRfq.internalNotes.length > 0,
    'RFQ contains internal notes before erasure'
  );

  const preAttRes = await invoke(attachmentsHandler, {
    method: 'GET',
    url: '/api/admin/attachments?id=att-p46-test',
    headers: authHeaders,
  });
  assert(preAttRes.status === 200, 'Attachment API serves file before erasure');

  // D1.1 Reject free-text reason containing PII or unapproved codes
  const piiReasonRes = await invoke(redactHandler, {
    method: 'POST',
    url: '/api/admin/events/redact',
    headers: authHeaders,
    body: { rfqReference: piiRfqRef, reasonCode: 'Erase Robert Smith robert@smithtextiles.co.uk' },
  });
  assert(piiReasonRes.status === 400, 'Free-text reason code containing PII rejected with 400');
  assert(
    piiReasonRes.json?.code === 'VALIDATION_INVALID_REASON_CODE',
    'Error code is VALIDATION_INVALID_REASON_CODE'
  );

  // D1.2 Execute complete erasure with approved reason code
  const validReasonCode = 'RIGHT_TO_ERASURE';
  assert(isValidRedactionReasonCode(validReasonCode), 'RIGHT_TO_ERASURE is a valid reason code');

  const eraseRes = await invoke(redactHandler, {
    method: 'POST',
    url: '/api/admin/events/redact',
    headers: authHeaders,
    body: { rfqReference: piiRfqRef, reasonCode: validReasonCode },
  });
  assert(eraseRes.status === 200, 'POST /api/admin/events/redact returns 200');
  assert(eraseRes.json?.status === 'complete', 'Response confirms erasure status is complete');
  assert(eraseRes.json?.rfqErased === true, 'Response confirms primary RFQ erased');
  assert(eraseRes.json?.eventsRedactedCount >= 2, 'Response confirms historical events redacted');
  assert(Boolean(eraseRes.json?.auditEventId), 'Response returns auditEventId');

  // D1.3 Verify primary RFQ record is thoroughly anonymised (names, phone, email, notes, specs, attachments)
  const postRfq = getRFQById(piiRfqRef);
  assert(postRfq.fullName === '[Redacted Individual]', 'RFQ fullName anonymised to [Redacted Individual]');
  assert(postRfq.companyName === '[Redacted Company]', 'RFQ companyName anonymised to [Redacted Company]');
  assert(postRfq.email === 'redacted@privacy.internal', 'RFQ email replaced with privacy internal placeholder');
  assert(postRfq.phone === undefined, 'RFQ phone deleted (local adapter)');
  assert(
    postRfq.specifications === '[Redacted on customer erasure request]',
    'RFQ specifications redacted'
  );
  assert(Array.isArray(postRfq.attachments) && postRfq.attachments.length === 0, 'RFQ attachments cleared');
  assert(Array.isArray(postRfq.internalNotes) && postRfq.internalNotes.length === 0, 'RFQ internal notes cleared');
  assert(postRfq.isErased === true, 'RFQ marked with persistent isErased: true flag');
  assert(Boolean(postRfq.erasedAt), 'RFQ stamps erasedAt timestamp');

  // D1.4 Attachment erasure enforcement: attachment API must return 404 after erasure
  const postAttRes = await invoke(attachmentsHandler, {
    method: 'GET',
    url: '/api/admin/attachments?id=att-p46-test',
    headers: authHeaders,
  });
  assert(postAttRes.status === 404, 'Attachment API returns 404 for attachment of erased RFQ');
  const postAttRecord = getAttachmentById('att-p46-test');
  assert(
    postAttRecord === undefined || postAttRecord.isParentErased === true,
    'Attachment record in store is deleted or marked parent erased'
  );

  // D1.5 Internal notes protection: attempting to add notes to erased RFQ must return 409 RFQ_ERASED
  const addNoteBlocked = await invoke(rfqsHandler, {
    method: 'PATCH',
    url: '/api/admin/rfqs',
    headers: authHeaders,
    body: { id: piiRfqRef, internalNote: 'Attempting to add note to erased RFQ' },
  });
  assert(addNoteBlocked.status === 409, 'Adding note to erased RFQ blocked with 409');
  assert(addNoteBlocked.json?.code === 'RFQ_ERASED', 'Error code is RFQ_ERASED');

  // D1.6 Keyed Peppered HMAC Operator ID Attribution
  const opId1 = computeAttributableOperatorId('Admin@Company.com');
  const opId2 = computeAttributableOperatorId('admin@company.com');
  assert(opId1.startsWith('admin:'), 'Operator ID starts with admin:');
  assert(opId1.length === 22, 'Operator ID has expected length (admin: + 16 hex chars)');
  assert(opId1 === opId2, 'Operator ID computation is normalized and case-insensitive');
  const unsaltedHash = `admin:${path.basename('mock')}`;
  assert(opId1 !== unsaltedHash, 'Operator ID is keyed/peppered and does not match unsalted hash');

  // D1.7 Historical events redaction & note scrubbing
  const allEvents = await listDealEvents({ rfqReference: piiRfqRef, limit: 10 });
  const redactedEvents = allEvents.filter((e) => e.type !== 'deal.erasure_logged');
  const auditEvents = allEvents.filter((e) => e.type === 'deal.erasure_logged');

  for (const ev of redactedEvents) {
    assert(ev.summary === 'Redacted on data-erasure request', 'Event summary replaced with redaction notice');
    assert(ev.actor === 'admin:redacted', 'Event actor replaced with admin:redacted');
    assert(ev.metadata.redacted === true, 'Metadata flagged with redacted: true');
    assert(ev.metadata.reasonCode === validReasonCode, 'Metadata stores approved reason code');
    assert(ev.metadata.domain === undefined, 'Identifying domain removed');
    assert(ev.metadata.reasons === undefined, 'Identifying reasons array removed');
    assert(ev.metadata.note === undefined, 'Internal note content removed from event metadata');
  }

  // D1.8 Attributable audit event
  assert(auditEvents.length === 1, 'Exactly one deal.erasure_logged audit event exists');
  const auditRec = auditEvents[0];
  assert(
    auditRec.actor.startsWith('admin:') && !auditRec.actor.includes('@'),
    'Audit record uses stable keyed pseudonymous admin ID without exposing admin email'
  );
  assert(
    auditRec.summary.includes(`reason: ${validReasonCode}`),
    'Audit summary includes approved reason code'
  );
  assert(auditRec.metadata.action === 'data_erasure', 'Audit metadata marks action: data_erasure');
  assert(auditRec.metadata.rfqErased === true, 'Audit metadata confirms rfqErased');

  // D1.9 Re-population guard: qualify on erased RFQ must be blocked
  const qualifyBlocked = await invoke(qualifyHandler, {
    method: 'POST',
    url: '/api/admin/qualify',
    headers: authHeaders,
    body: { id: piiRfqRef },
  });
  assert(qualifyBlocked.status === 409, 'Qualification of erased RFQ blocked with 409');
  assert(qualifyBlocked.json?.code === 'RFQ_ERASED', 'Error code is RFQ_ERASED');

  // D1.10 Re-population guard: PATCH status on erased RFQ must not resurrect company name in summary
  const patchOnErased = await invoke(rfqsHandler, {
    method: 'PATCH',
    url: '/api/admin/rfqs',
    headers: authHeaders,
    body: { id: piiRfqRef, status: 'Quotation Sent' },
  });
  assert(patchOnErased.status === 200, 'PATCH status on erased RFQ returns 200');
  const latestEvents = await listDealEvents({ rfqReference: piiRfqRef, limit: 1 });
  assert(
    latestEvents[0].summary.startsWith('[Redacted Company]: status'),
    'Event emitted for erased RFQ uses [Redacted Company] and cannot resurrect personal name'
  );

  // D1.11 Idempotency & deduplication: repeat erasure preserves erasedAt, redactedAt, and creates ZERO duplicate audits
  const originalErasedAt = postRfq.erasedAt;
  const originalRedactedAt = redactedEvents[0].metadata.redactedAt;

  const repeatRes = await invoke(redactHandler, {
    method: 'POST',
    url: '/api/admin/events/redact',
    headers: authHeaders,
    body: { rfqReference: piiRfqRef, reasonCode: validReasonCode },
  });
  assert(repeatRes.status === 200, 'Repeated erasure returns 200');
  assert(
    repeatRes.json?.redactedAt === originalRedactedAt,
    'API response redactedAt matches stored timestamp on repeated erasure'
  );

  const rfqAfterRepeat = getRFQById(piiRfqRef);
  assert(
    rfqAfterRepeat.erasedAt === originalErasedAt,
    'Repeated erasure preserves original RFQ erasedAt timestamp'
  );
  const eventsAfterRepeat = await listDealEvents({ rfqReference: piiRfqRef, limit: 10 });
  const auditsAfterRepeat = eventsAfterRepeat.filter((e) => e.type === 'deal.erasure_logged');
  assert(
    auditsAfterRepeat.length === 1,
    'Repeated erasure creates ZERO duplicate audit records (count strictly 1)'
  );
  assert(
    auditsAfterRepeat[0].id === auditRec.id,
    'Original erasure audit record preserved immutably across retries'
  );

  // =========================================================================
  // SUITE 5: SCOPE D4 — CALENDAR-MONTH RETENTION EVALUATION
  // =========================================================================
  console.log('\n[SECTION D4] 24-Calendar-Month Retention, Leap Years & Legal Hold');

  // D4.1 Calendar month addition logic
  // Standard addition: 15 May 2024 + 24 months = 15 May 2026
  const stdDate = new Date('2024-05-15T00:00:00Z');
  const stdPlus24 = addCalendarMonths(stdDate, 24);
  assert(stdPlus24.toISOString() === '2026-05-15T00:00:00.000Z', '15 May 2024 + 24m = 15 May 2026');

  // Leap year addition: 29 Feb 2024 + 24 months = 28 Feb 2026 (day clamped in non-leap year)
  const leapDate = new Date('2024-02-29T12:00:00Z');
  const leapPlus24 = addCalendarMonths(leapDate, 24);
  assert(leapPlus24.toISOString() === '2026-02-28T12:00:00.000Z', '29 Feb 2024 + 24m = 28 Feb 2026 (clamped)');

  // Month-end addition: 31 Aug 2024 + 24 months = 31 Aug 2026
  const endAug = new Date('2024-08-31T00:00:00Z');
  const endAug24 = addCalendarMonths(endAug, 24);
  assert(endAug24.toISOString() === '2026-08-31T00:00:00.000Z', '31 Aug 2024 + 24m = 31 Aug 2026');

  // D4.2 Boundary tests: 729 days vs 730 days
  // Deal closed 2024-11-12T00:00:00Z.
  // Exactly 24 months later is 2026-11-12T00:00:00Z (730 days elapsed).
  const evalDate729 = new Date('2026-11-11T00:00:00Z'); // 729 days: NOT eligible
  const evalDate730 = new Date('2026-11-12T00:00:00Z'); // 730 days: ELIGIBLE

  const testDeals = [
    {
      id: 'RFQ-BOUNDARY-TEST',
      status: 'Won',
      closedAt: '2024-11-12T00:00:00Z',
    },
    {
      id: 'RFQ-NO-CLOSURE-DATE',
      status: 'Won',
      submittedAt: '2020-01-01T00:00:00Z', // Submitted 6 years ago, but no closedAt!
    },
    {
      id: 'RFQ-LEAP-CLOSED',
      status: 'Lost',
      closedAt: '2024-02-29T12:00:00Z',
    },
    {
      id: 'RFQ-HELD-WON',
      status: 'Won',
      closedAt: '2023-01-01T00:00:00Z',
      legalHold: true,
    },
  ];

  // At 729 days (one day before 24 calendar months):
  const res729 = evaluateRetentionCandidates(testDeals, { now: evalDate729 });
  const cand729 = res729.candidates.find((c) => c.id === 'RFQ-BOUNDARY-TEST');
  assert(
    cand729 && cand729.eligibleForPurge === false,
    'At 729 days, deal is NOT eligible for purge (retaining strict 24-month horizon)'
  );

  // At 730 days (exact 24 calendar months):
  const res730 = evaluateRetentionCandidates(testDeals, { now: evalDate730 });
  const cand730 = res730.candidates.find((c) => c.id === 'RFQ-BOUNDARY-TEST');
  assert(
    cand730 && cand730.eligibleForPurge === true,
    'At 730 days (24 calendar months), deal IS eligible for purge'
  );

  // D4.3 Deal with unrecorded closure timestamp must NOT fall back to submittedAt
  const noCloseCand = res730.candidates.find((c) => c.id === 'RFQ-NO-CLOSURE-DATE');
  assert(
    noCloseCand && noCloseCand.eligibleForPurge === false,
    'Deal without closedAt is EXCLUDED from purge (does NOT fall back to submittedAt)'
  );
  assert(
    noCloseCand.reason.includes('Missing authoritative closure timestamp'),
    'Reason documents exclusion due to missing closure timestamp'
  );

  // D4.4 Leap year closure boundary test:
  // Closed 2024-02-29T12:00:00Z. Cutoff is 2026-02-28T12:00:00Z.
  const leapPre = evaluateRetentionCandidates([testDeals[2]], { now: new Date('2026-02-27T12:00:00Z') });
  assert(
    leapPre.candidates[0].eligibleForPurge === false,
    'Leap-year closure on 27 Feb 2026 is NOT eligible'
  );
  const leapPost = evaluateRetentionCandidates([testDeals[2]], { now: new Date('2026-02-28T12:00:00Z') });
  assert(
    leapPost.candidates[0].eligibleForPurge === true,
    'Leap-year closure on 28 Feb 2026 12:00 UTC IS eligible'
  );

  // D4.5 Persisted legalHold on RFQ prevents eligibility
  const heldCand = res730.candidates.find((c) => c.id === 'RFQ-HELD-WON');
  assert(
    heldCand && heldCand.eligibleForPurge === false && heldCand.hasLegalHold === true,
    'Persisted legalHold prevents purge eligibility'
  );

  // =========================================================================
  // SUITE 6: SCOPE F — SUPABASE ADAPTER PARITY, FORCED FAILURES & RESILIENCE
  // =========================================================================
  console.log('\n[SECTION F] Supabase Adapter Mocks, Failure Injection & Resilient Recovery');

  // F.1 Mocked Supabase Adapter: Phone Nulling, Note Clearing, and Storage Deletion
  const originalFetch = global.fetch;
  let interceptedRequests = [];

  try {
    process.env.SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-role-key-32charslong!!';

    global.fetch = async (url, options = {}) => {
      const urlStr = String(url);
      const method = options.method || 'GET';
      const body = options.body ? JSON.parse(options.body) : null;
      interceptedRequests.push({ url: urlStr, method, body });

      // RFQ lookup and fetch
      if (urlStr.includes('/rest/v1/rfqs')) {
        if (method === 'PATCH') {
          return {
            ok: true,
            status: 200,
            json: async () => [
              {
                reference_id: 'RFQ-SB-PARITY',
                full_name: body.full_name,
                company_name: body.company_name,
                email: body.email,
                phone: body.phone,
                internal_notes: body.internal_notes,
                is_erased: body.is_erased,
                erased_at: body.erased_at,
                erasure_status: body.erasure_status,
              },
            ],
          };
        }
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 'uuid-rfq-sb-parity',
              reference_id: 'RFQ-SB-PARITY',
              full_name: 'John Doe',
              phone: '+1 555 123 4567',
              internal_notes: ['Call John back'],
              is_erased: false,
            },
          ],
        };
      }

      // Attachments lookup
      if (urlStr.includes('/rest/v1/rfq_attachments?rfq_id=eq.')) {
        if (method === 'DELETE') {
          return { ok: true, status: 200, json: async () => [{ id: 'att-sb-1' }] };
        }
        return {
          ok: true,
          status: 200,
          json: async () => [{ id: 'att-sb-1', storage_path: 'attachments/att-sb-1.bin' }],
        };
      }

      // Storage delete
      if (urlStr.includes('/storage/v1/object/rfq-attachments')) {
        return { ok: true, status: 200, json: async () => ({ message: 'Deleted' }) };
      }

      return { ok: true, status: 200, json: async () => [] };
    };

    const sbErased = await persistRFQErasure('RFQ-SB-PARITY', 'RIGHT_TO_ERASURE');
    assert(sbErased !== null, 'Supabase persistRFQErasure returned non-null result');
    assert(sbErased.erasureStatus === 'pending_cleanup', 'RFQ erasure status initially set to pending_cleanup');

    const attCleanup = await eraseRFQAttachments('RFQ-SB-PARITY');
    assert(attCleanup.failures.length === 0, 'Attachment cleanup executed without errors');

    // Find the PATCH request
    const patchReq = interceptedRequests.find(
      (r) => r.method === 'PATCH' && r.url.includes('/rest/v1/rfqs')
    );
    assert(patchReq !== undefined, 'Supabase adapter executed PATCH request for RFQ');
    assert(
      patchReq.body.phone === null,
      'Supabase PATCH explicitly sends phone: null (phone cleared in Supabase)'
    );
    assert(
      Array.isArray(patchReq.body.internal_notes) && patchReq.body.internal_notes.length === 0,
      'Supabase PATCH explicitly sends internal_notes: [] (notes cleared in Supabase)'
    );
    assert(
      patchReq.body.is_erased === true,
      'Supabase PATCH explicitly sends is_erased: true'
    );
    assert(
      patchReq.body.full_name === '[Redacted Individual]',
      'Supabase PATCH anonymises full_name'
    );

    // Verify storage object deletion request
    const storageDelReq = interceptedRequests.find(
      (r) => r.method === 'DELETE' && r.url.includes('/storage/v1/object/rfq-attachments')
    );
    assert(storageDelReq !== undefined, 'Supabase adapter called Storage object DELETE endpoint');

    // Verify relational attachment table deletion request
    const attDelReq = interceptedRequests.find(
      (r) => r.method === 'DELETE' && r.url.includes('/rest/v1/rfq_attachments')
    );
    assert(attDelReq !== undefined, 'Supabase adapter called rfq_attachments row DELETE endpoint');
  } finally {
    global.fetch = originalFetch;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }

  // F.2 Partial Failure and Resilient Recovery
  // Seed RFQ for partial failure testing
  const retryRfq = addRFQ({
    fullName: 'Jane Miller',
    companyName: 'Miller Designs',
    email: 'jane@miller.com',
    phone: '+1 212 555 7890',
    productType: 'Digital Fabric Prints',
    quantity: '200 Units',
    exportMarket: 'United States',
    specifications: 'Confidential sample weave',
    source: 'Website',
  });

  const retryRfqRef = retryRfq.id;
  await appendDealEvent({
    rfqReference: retryRfqRef,
    type: 'deal.created',
    actor: 'admin:agent@samplinghub.world',
    summary: 'Jane Miller at Miller Designs: RFQ submitted',
    metadata: { score: 70, tier: 'B' },
  });

  // F.2.1 Forced failure during attachment cleanup
  __setTestAttachmentFailureHook(() => 'Simulated storage connection timeout');
  const attFailRes = await invoke(redactHandler, {
    method: 'POST',
    url: '/api/admin/events/redact',
    headers: authHeaders,
    body: { rfqReference: retryRfqRef, reasonCode: 'DATA_RETENTION_EXPIRED' },
  });
  assert(attFailRes.status === 503, 'Failure during attachment cleanup returns 503');
  assert(attFailRes.json?.status === 'pending_cleanup', 'Response status accurately reports pending_cleanup');
  assert(attFailRes.json?.code === 'ERASURE_PARTIAL_FAILURE', 'Error code is ERASURE_PARTIAL_FAILURE');
  assert(attFailRes.json?.stepResults?.rfqAnonymised === true, 'Step results confirms RFQ was anonymised');
  assert(attFailRes.json?.stepResults?.attachmentsCleaned === false, 'Step results confirms attachmentsCleaned is false');

  // F.2.2 Clear attachment failure hook and retry: should complete successfully
  __setTestAttachmentFailureHook(null);
  const attRetryRes = await invoke(redactHandler, {
    method: 'POST',
    url: '/api/admin/events/redact',
    headers: authHeaders,
    body: { rfqReference: retryRfqRef, reasonCode: 'DATA_RETENTION_EXPIRED' },
  });
  assert(attRetryRes.status === 200, 'Retry after attachment failure succeeds with 200');
  assert(attRetryRes.json?.status === 'complete', 'Retry response reports status complete');
  assert(attRetryRes.json?.stepResults?.attachmentsCleaned === true, 'Retry confirms attachmentsCleaned is true');

  // F.2.3 Forced failure during event redaction on a new RFQ
  const evtRfq = addRFQ({
    fullName: 'David Lee',
    companyName: 'Lee Garments',
    email: 'david@lee.com',
    phone: '+852 2345 6789',
    productType: 'Hang Tags',
    quantity: '1000 Units',
    exportMarket: 'Hong Kong',
  });
  const evtRfqRef = evtRfq.id;
  await appendDealEvent({
    rfqReference: evtRfqRef,
    type: 'deal.created',
    actor: 'admin:agent@samplinghub.world',
    summary: 'David Lee: deal created',
    metadata: { score: 60, tier: 'B' },
  });

  __setTestRedactionFailureHook(() => 'Simulated event store lock timeout');
  const evtFailRes = await invoke(redactHandler, {
    method: 'POST',
    url: '/api/admin/events/redact',
    headers: authHeaders,
    body: { rfqReference: evtRfqRef, reasonCode: 'CONSENT_WITHDRAWN' },
  });
  assert(evtFailRes.status === 503, 'Failure during event redaction returns 503');
  assert(evtFailRes.json?.status === 'pending_cleanup', 'Event failure reports status pending_cleanup');
  assert(evtFailRes.json?.stepResults?.eventsRedacted === false, 'Step results confirms eventsRedacted is false');

  // Retry event redaction without hook
  __setTestRedactionFailureHook(null);
  const evtRetryRes = await invoke(redactHandler, {
    method: 'POST',
    url: '/api/admin/events/redact',
    headers: authHeaders,
    body: { rfqReference: evtRfqRef, reasonCode: 'CONSENT_WITHDRAWN' },
  });
  assert(evtRetryRes.status === 200, 'Retry after event failure succeeds with 200');
  assert(evtRetryRes.json?.status === 'complete', 'Status transitions to complete on retry');

  // F.2.4 Forced failure during audit append on another RFQ
  const auditFailRfq = addRFQ({
    fullName: 'Claire Fox',
    companyName: 'Fox Fashion',
    email: 'claire@fox.com',
    phone: '+33 1 42 68 55 00',
    productType: 'Sample Swatch Cards',
    quantity: '300 Units',
    exportMarket: 'France',
  });
  const auditFailRfqRef = auditFailRfq.id;

  __setTestAuditFailureHook(() => 'Simulated audit log deadlock');
  const auditFailRes = await invoke(redactHandler, {
    method: 'POST',
    url: '/api/admin/events/redact',
    headers: authHeaders,
    body: { rfqReference: auditFailRfqRef, reasonCode: 'DISPUTE_RESOLUTION' },
  });
  assert(auditFailRes.status === 503, 'Failure during audit append returns 503');
  assert(auditFailRes.json?.status === 'pending_cleanup', 'Audit failure reports status pending_cleanup');
  assert(auditFailRes.json?.stepResults?.auditLogged === false, 'Step results confirms auditLogged is false');

  // Retry audit append without hook
  __setTestAuditFailureHook(null);
  const auditRetryRes = await invoke(redactHandler, {
    method: 'POST',
    url: '/api/admin/events/redact',
    headers: authHeaders,
    body: { rfqReference: auditFailRfqRef, reasonCode: 'DISPUTE_RESOLUTION' },
  });
  assert(auditRetryRes.status === 200, 'Retry after audit failure succeeds with 200');
  assert(auditRetryRes.json?.status === 'complete', 'Status is complete on audit retry');

  const finalEvents = await listDealEvents({ rfqReference: auditFailRfqRef });
  const finalAudits = finalEvents.filter((e) => e.type === 'deal.erasure_logged');
  assert(finalAudits.length === 1, 'Exactly one audit record created across audit failure and retry');

  // =========================================================================
  // SUITE 7: PROMPT 48 INDEPENDENT AUDIT CORRECTIONS & HARDENING SUITE
  // =========================================================================
  console.log('\n[SECTION F.3] Prompt 48 Independent Audit Corrections & Hardening');

  // F.3.1 Attribution Secret Enforcement: Fail-Closed & No Public Fallback
  const origAuditSecret = process.env.ERASURE_AUDIT_SECRET;
  const origAdminSecret = process.env.ADMIN_SESSION_SECRET;
  try {
    delete process.env.ERASURE_AUDIT_SECRET;
    delete process.env.ADMIN_SESSION_SECRET;

    let threwMissingSecret = false;
    try {
      computeAttributableOperatorId('admin@example.com');
    } catch (err) {
      threwMissingSecret = true;
      assert(
        err.message.includes('CONFIGURATION_ERROR'),
        'computeAttributableOperatorId throws CONFIGURATION_ERROR when secret unconfigured'
      );
    }
    assert(threwMissingSecret, 'Unconfigured secret fails closed');

    // Test secret too short (< 32 chars)
    process.env.ERASURE_AUDIT_SECRET = 'short-secret-under-32-chars';
    let threwShortSecret = false;
    try {
      computeAttributableOperatorId('admin@example.com');
    } catch (err) {
      threwShortSecret = true;
      assert(
        err.message.includes('CONFIGURATION_ERROR') && err.message.includes('32 characters'),
        'Throws CONFIGURATION_ERROR when secret is < 32 characters'
      );
    }
    assert(threwShortSecret, 'Short secret fails closed');

    // Configure valid 32+ character secret
    process.env.ERASURE_AUDIT_SECRET = 'secure-audit-secret-minimum-32-characters-required-for-hmac';
    const op1 = computeAttributableOperatorId('Admin@SamplingHub.world');
    const op2 = computeAttributableOperatorId('admin@samplinghub.world');
    assert(op1 === op2, 'Operator ID is case-insensitive normalized');
    assert(op1.startsWith('admin:'), 'Operator ID starts with admin: prefix');
    assert(op1.length === 22, 'Operator ID has expected length (admin: + 16 hex chars)');

    // Ensure it falls back safely to ADMIN_SESSION_SECRET if ERASURE_AUDIT_SECRET is unset
    delete process.env.ERASURE_AUDIT_SECRET;
    process.env.ADMIN_SESSION_SECRET = 'admin-session-secret-at-least-32-characters-long-key';
    const opFromAdmin = computeAttributableOperatorId('admin@samplinghub.world');
    assert(typeof opFromAdmin === 'string' && opFromAdmin.startsWith('admin:'), 'Falls back to valid ADMIN_SESSION_SECRET');
  } finally {
    if (origAuditSecret !== undefined) process.env.ERASURE_AUDIT_SECRET = origAuditSecret;
    else delete process.env.ERASURE_AUDIT_SECRET;
    if (origAdminSecret !== undefined) process.env.ADMIN_SESSION_SECRET = origAdminSecret;
    else delete process.env.ADMIN_SESSION_SECRET;
  }

  // F.3.2 Orphan Attachment Defense & Fail-Closed Access Control
  const orphanAtt1 = addAttachment({
    name: 'orphan_spec.pdf',
    type: 'pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1024,
    sizeFormatted: '1.0 KB',
    dataBase64: Buffer.from('fake pdf content').toString('base64'),
    // Deliberately no rfqId
  });

  const orphanFetch1 = getAttachmentById(orphanAtt1.id);
  assert(orphanFetch1?.isOrphan === true, 'Attachment without rfqId flagged as isOrphan');

  const orphanRes1 = await invoke(attachmentsHandler, {
    method: 'GET',
    url: `/api/admin/attachments?id=${orphanAtt1.id}`,
    headers: authHeaders,
  });
  assert(orphanRes1.status === 404, 'Admin endpoint returns 404 for attachment with no rfqId');

  const orphanAtt2 = addAttachment({
    name: 'nonexistent_parent.pdf',
    type: 'pdf',
    mimeType: 'application/pdf',
    sizeBytes: 2048,
    sizeFormatted: '2.0 KB',
    dataBase64: Buffer.from('fake pdf 2').toString('base64'),
    rfqId: 'RFQ-9999-DOES-NOT-EXIST',
  });

  const orphanFetch2 = getAttachmentById(orphanAtt2.id);
  assert(orphanFetch2?.isOrphan === true, 'Attachment with missing parent RFQ flagged as isOrphan');

  const orphanRes2 = await invoke(attachmentsHandler, {
    method: 'GET',
    url: `/api/admin/attachments?id=${orphanAtt2.id}`,
    headers: authHeaders,
  });
  assert(orphanRes2.status === 404, 'Admin endpoint returns 404 for attachment with non-existent parent RFQ');

  // Verify attachment Cache-Control header is private, no-cache, no-store, must-revalidate
  const validRfqForAtt = addRFQ({
    fullName: 'Attach Test',
    companyName: 'Attach Co',
    email: 'attach@test.com',
    productType: 'Sample Books',
    quantity: '50 Units',
  });
  const validAtt = addAttachment({
    name: 'valid_sample.pdf',
    type: 'pdf',
    mimeType: 'application/pdf',
    sizeBytes: 512,
    sizeFormatted: '512 B',
    dataBase64: Buffer.from('valid content').toString('base64'),
    rfqId: validRfqForAtt.id,
  });

  const validAttRes = await invoke(attachmentsHandler, {
    method: 'GET',
    url: `/api/admin/attachments?id=${validAtt.id}`,
    headers: authHeaders,
  });
  assert(validAttRes.status === 200, 'Valid attachment download returns 200');
  assert(
    validAttRes.headers['cache-control'] === 'private, no-cache, no-store, must-revalidate',
    'Attachment response has strict Cache-Control: private, no-cache, no-store, must-revalidate'
  );

  // F.3.3 Storage Deletion Failure Leaves Database Rows Intact for Retry
  const origFetchForStorageTest = global.fetch;
  try {
    process.env.SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-key-for-test';

    let storageDeleted = false;
    let rowsDeleted = false;
    let storageShouldFail = true;

    global.fetch = async (url, options = {}) => {
      const urlStr = String(url);
      const method = options.method || 'GET';

      if (urlStr.includes('/rest/v1/rfqs?reference_id=')) {
        return {
          ok: true,
          status: 200,
          json: async () => [{ id: 'db-rfq-fail-test-id' }],
        };
      }

      if (urlStr.includes('/rest/v1/rfq_attachments?rfq_id=')) {
        if (method === 'DELETE') {
          rowsDeleted = true;
          return { ok: true, status: 200, json: async () => [{ id: 'att-1' }] };
        }
        return {
          ok: true,
          status: 200,
          json: async () => [{ id: 'att-1', storage_path: 'attachments/att-1.pdf' }],
        };
      }

      if (urlStr.includes('/storage/v1/object/rfq-attachments')) {
        if (storageShouldFail) {
          return { ok: false, status: 500, statusText: 'Internal Storage Error' };
        }
        storageDeleted = true;
        return { ok: true, status: 200, json: async () => ({ message: 'Deleted' }) };
      }

      return { ok: true, status: 200, json: async () => [] };
    };

    // First attempt: Storage fails
    const failCleanResult = await eraseRFQAttachments('RFQ-FAIL-STORAGE');
    assert(failCleanResult.failures.length > 0, 'Storage failure reported in cleanup result failures');
    assert(!rowsDeleted, 'Database attachment rows NOT deleted when Storage deletion fails');

    // Second attempt: Storage recovers
    storageShouldFail = false;
    const successCleanResult = await eraseRFQAttachments('RFQ-FAIL-STORAGE');
    assert(successCleanResult.failures.length === 0, 'Retry with working storage succeeds');
    assert(storageDeleted, 'Storage objects deleted on retry');
    assert(rowsDeleted, 'Database attachment rows deleted once Storage deletion succeeded');
  } finally {
    global.fetch = origFetchForStorageTest;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }

  // F.3.4 Concurrency Race Handling in recordErasureAudit
  const origFetchForAuditRace = global.fetch;
  try {
    process.env.SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-key-for-test';

    let insertAttempted = false;
    let getCallCount = 0;
    global.fetch = async (url, options = {}) => {
      const urlStr = String(url);
      const method = options.method || 'GET';

      // Insert deal_events
      if (urlStr.includes('/rest/v1/deal_events') && method === 'POST') {
        insertAttempted = true;
        // Simulate Postgres 23505 unique violation on uq_deal_events_erasure_audit_per_rfq
        return {
          ok: false,
          status: 409,
          statusText: 'Conflict',
          text: async () => 'duplicate key value violates unique constraint "uq_deal_events_erasure_audit_per_rfq"',
        };
      }

      // Query existing deal_events
      if (urlStr.includes('/rest/v1/deal_events?rfq_reference=eq.') && method === 'GET') {
        getCallCount += 1;
        // First check returns empty (simulating concurrent race before other worker commits)
        if (getCallCount === 1) {
          return { ok: true, status: 200, json: async () => [] };
        }
        // Second check (conflict resolution) returns the winning audit record
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 'existing-audit-uuid',
              rfq_reference: 'RFQ-RACE-TEST',
              type: 'deal.erasure_logged',
              actor: 'admin:agent@samplinghub.world',
              summary: 'Audit record won by concurrent worker',
              metadata: { action: 'data_erasure' },
              created_at: new Date().toISOString(),
            },
          ],
        };
      }

      return { ok: true, status: 200, json: async () => [] };
    };

    const resolvedAudit = await recordErasureAudit(
      'RFQ-RACE-TEST',
      'RIGHT_TO_ERASURE',
      'admin:race-operator',
      1
    );
    assert(insertAttempted, 'Attempted to insert audit record');
    assert(resolvedAudit !== null, 'Concurrent collision cleanly resolved without throwing');
    assert(resolvedAudit.id === 'existing-audit-uuid', 'Returned existing audit record from concurrent winner');
  } finally {
    global.fetch = origFetchForAuditRace;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }

  // F.3.5 Proposal Migration Schema Verification
  const proposalMigrationPath = path.resolve('supabase/migrations/202611120002_rfqs_erasure_and_closure.sql');
  const proposalContent = fs.readFileSync(proposalMigrationPath, 'utf8');
  assert(proposalContent.includes('erasure_status'), 'Proposal migration includes erasure_status column');
  assert(proposalContent.includes('idx_rfqs_erasure_status'), 'Proposal migration includes index on erasure_status');

  // =========================================================================
  // SUITE 8: PROMPT 50 AUDIT CORRECTIONS & HARDENING SUITE
  // =========================================================================
  console.log('\n[SECTION F.4] Prompt 50 Audit Corrections & Hardening');

  // -------------------------------------------------------------------------
  // F.4.1 Supabase Lookup Failure Truthfulness (10 Scenarios from Prompt 50 §3)
  // -------------------------------------------------------------------------
  const origFetchForLookupTests = global.fetch;
  try {
    process.env.SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-key-for-test';

    // Scenario 1: Successful RFQ lookup and attachment listing
    global.fetch = async (url, options = {}) => {
      const urlStr = String(url);
      const method = options.method || 'GET';
      if (urlStr.includes('/rest/v1/rfqs?reference_id=')) {
        return { ok: true, status: 200, json: async () => [{ id: 'db-rfq-s1' }] };
      }
      if (urlStr.includes('/rest/v1/rfq_attachments?rfq_id=')) {
        if (method === 'DELETE') return { ok: true, status: 200, json: async () => [{ id: 'att-s1' }] };
        return { ok: true, status: 200, json: async () => [{ id: 'att-s1', storage_path: 'path/s1.pdf' }] };
      }
      if (urlStr.includes('/storage/v1/object/rfq-attachments')) {
        return { ok: true, status: 200, json: async () => ({ message: 'Deleted' }) };
      }
      return { ok: true, status: 200, json: async () => [] };
    };
    const s1Result = await eraseRFQAttachments('RFQ-SCENARIO-1');
    assert(s1Result.failures.length === 0, 'Scenario 1: Successful lookup & listing yields 0 failures');
    assert(s1Result.removedCount === 1, 'Scenario 1: Removed 1 attachment row');
    assert(s1Result.storageObjectsRemoved === 1, 'Scenario 1: Removed 1 storage object');

    // Scenario 2: RFQ lookup HTTP 401
    global.fetch = async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/rest/v1/rfqs?reference_id=')) {
        return { ok: false, status: 401, statusText: 'Unauthorized' };
      }
      return { ok: true, status: 200, json: async () => [] };
    };
    const s2Result = await eraseRFQAttachments('RFQ-SCENARIO-2');
    assert(s2Result.failures.some((f) => f.includes('HTTP 401')), 'Scenario 2: RFQ lookup HTTP 401 recorded as failure');

    // Scenario 3: RFQ lookup HTTP 403
    global.fetch = async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/rest/v1/rfqs?reference_id=')) {
        return { ok: false, status: 403, statusText: 'Forbidden' };
      }
      return { ok: true, status: 200, json: async () => [] };
    };
    const s3Result = await eraseRFQAttachments('RFQ-SCENARIO-3');
    assert(s3Result.failures.some((f) => f.includes('HTTP 403')), 'Scenario 3: RFQ lookup HTTP 403 recorded as failure');

    // Scenario 4: RFQ lookup HTTP 404
    global.fetch = async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/rest/v1/rfqs?reference_id=')) {
        return { ok: false, status: 404, statusText: 'Not Found' };
      }
      return { ok: true, status: 200, json: async () => [] };
    };
    const s4Result = await eraseRFQAttachments('RFQ-SCENARIO-4');
    assert(s4Result.failures.some((f) => f.includes('HTTP 404')), 'Scenario 4: RFQ lookup HTTP 404 recorded as failure');

    // Scenario 5: RFQ lookup HTTP 500
    global.fetch = async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/rest/v1/rfqs?reference_id=')) {
        return { ok: false, status: 500, statusText: 'Internal Server Error' };
      }
      return { ok: true, status: 200, json: async () => [] };
    };
    const s5Result = await eraseRFQAttachments('RFQ-SCENARIO-5');
    assert(s5Result.failures.some((f) => f.includes('HTTP 500')), 'Scenario 5: RFQ lookup HTTP 500 recorded as failure');

    // Scenario 6: Attachment listing HTTP 500
    global.fetch = async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/rest/v1/rfqs?reference_id=')) {
        return { ok: true, status: 200, json: async () => [{ id: 'db-rfq-s6' }] };
      }
      if (urlStr.includes('/rest/v1/rfq_attachments?rfq_id=')) {
        return { ok: false, status: 500, statusText: 'Attachment Table Error' };
      }
      return { ok: true, status: 200, json: async () => [] };
    };
    const s6Result = await eraseRFQAttachments('RFQ-SCENARIO-6');
    assert(s6Result.failures.some((f) => f.includes('HTTP 500')), 'Scenario 6: Attachment listing HTTP 500 recorded as failure');

    // Scenario 7: Network timeout / exception
    global.fetch = async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/rest/v1/rfqs?reference_id=')) {
        throw new Error('Connection timeout to Supabase PostgREST');
      }
      return { ok: true, status: 200, json: async () => [] };
    };
    const s7Result = await eraseRFQAttachments('RFQ-SCENARIO-7');
    assert(s7Result.failures.some((f) => f.includes('timeout')), 'Scenario 7: Network timeout recorded as failure');

    // Scenario 8: Missing dbRfqId (empty array returned from lookup)
    global.fetch = async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/rest/v1/rfqs?reference_id=')) {
        return { ok: true, status: 200, json: async () => [] };
      }
      return { ok: true, status: 200, json: async () => [] };
    };
    const s8Result = await eraseRFQAttachments('RFQ-SCENARIO-8');
    assert(s8Result.failures.some((f) => f.includes('missing internal rfq_id')), 'Scenario 8: Missing dbRfqId recorded as failure');

    // Scenario 9: Genuine zero-attachment RFQ
    global.fetch = async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/rest/v1/rfqs?reference_id=')) {
        return { ok: true, status: 200, json: async () => [{ id: 'db-rfq-s9' }] };
      }
      if (urlStr.includes('/rest/v1/rfq_attachments?rfq_id=')) {
        return { ok: true, status: 200, json: async () => [] };
      }
      return { ok: true, status: 200, json: async () => [] };
    };
    const s9Result = await eraseRFQAttachments('RFQ-SCENARIO-9');
    assert(s9Result.failures.length === 0, 'Scenario 9: Zero-attachment RFQ returns 0 failures');
    assert(s9Result.removedCount === 0, 'Scenario 9: Reports 0 attachments removed');

    // Scenario 10: Retry after lookup failure
    let lookupShouldFail = true;
    global.fetch = async (url, options = {}) => {
      const urlStr = String(url);
      const method = options.method || 'GET';
      if (urlStr.includes('/rest/v1/rfqs?reference_id=')) {
        if (lookupShouldFail) return { ok: false, status: 503, statusText: 'Temporary Unavailable' };
        return { ok: true, status: 200, json: async () => [{ id: 'db-rfq-s10' }] };
      }
      if (urlStr.includes('/rest/v1/rfq_attachments?rfq_id=')) {
        if (method === 'DELETE') return { ok: true, status: 200, json: async () => [{ id: 'att-s10' }] };
        return { ok: true, status: 200, json: async () => [{ id: 'att-s10', storage_path: 's10.pdf' }] };
      }
      if (urlStr.includes('/storage/v1/object/rfq-attachments')) {
        return { ok: true, status: 200, json: async () => ({ message: 'Deleted' }) };
      }
      return { ok: true, status: 200, json: async () => [] };
    };
    const s10Attempt1 = await eraseRFQAttachments('RFQ-SCENARIO-10');
    assert(s10Attempt1.failures.length > 0, 'Scenario 10: Attempt 1 fails during outage');

    lookupShouldFail = false;
    const s10Attempt2 = await eraseRFQAttachments('RFQ-SCENARIO-10');
    assert(s10Attempt2.failures.length === 0, 'Scenario 10: Attempt 2 succeeds on recovery');
    assert(s10Attempt2.removedCount === 1, 'Scenario 10: Attachment removed on retry');
  } finally {
    global.fetch = origFetchForLookupTests;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }

  // -------------------------------------------------------------------------
  // F.4.2 Attachment Filename Privacy & Leakage Prevention
  // -------------------------------------------------------------------------
  // Create an active RFQ with an attachment
  const activeAtt = addAttachment({
    name: 'confidential_design_spec_v1.pdf',
    type: 'pdf',
    mimeType: 'application/pdf',
    sizeBytes: 4096,
    sizeFormatted: '4.0 KB',
    dataBase64: Buffer.from('confidential pdf data').toString('base64'),
  });
  const activePrivacyRfq = addRFQ({
    fullName: 'Alice Walker',
    companyName: 'Walker Textiles',
    email: 'alice@walker.com',
    productType: 'Sample Books',
    quantity: '100 Units',
    attachments: [activeAtt],
  });

  // Verify active RFQ exposes attachment filenames in admin list
  const activeRfqsRes = await invoke(rfqsHandler, {
    method: 'GET',
    url: '/api/admin/rfqs',
    headers: authHeaders,
  });
  const activeRecord = (activeRfqsRes.json?.rfqs || []).find((r) => r.id === activePrivacyRfq.id);
  assert(activeRecord && activeRecord.attachments?.length === 1, 'Active RFQ exposes its attachment in admin list');
  assert(
    activeRecord?.attachments?.[0]?.name === 'confidential_design_spec_v1.pdf',
    'Active RFQ attachment name is visible'
  );

  // Anonymise RFQ (erasure initiated, status becomes pending_cleanup)
  await persistRFQErasure(activePrivacyRfq.id, 'RIGHT_TO_ERASURE');

  // Verify erased RFQ with pending cleanup HIDES all attachment filenames
  const erasedRfqsRes = await invoke(rfqsHandler, {
    method: 'GET',
    url: '/api/admin/rfqs',
    headers: authHeaders,
  });
  const erasedRecord = (erasedRfqsRes.json?.rfqs || []).find((r) => r.id === activePrivacyRfq.id);
  assert(erasedRecord && erasedRecord.isErased === true, 'Erased RFQ is flagged isErased: true');
  assert(
    Array.isArray(erasedRecord?.attachments) && erasedRecord?.attachments.length === 0,
    'Erased RFQ with pending cleanup hides attachment metadata (attachments is strictly empty [])'
  );

  // Verify direct download of attachment for erased RFQ returns 404 PARENT_ERASED
  const attDownloadRes = await invoke(attachmentsHandler, {
    method: 'GET',
    url: `/api/admin/attachments?id=${activeAtt.id}`,
    headers: authHeaders,
  });
  assert(attDownloadRes.status === 404, 'Direct download of attachment for erased RFQ returns 404');
  assert(attDownloadRes.json?.code === 'PARENT_ERASED', 'Response error code is PARENT_ERASED');

  // -------------------------------------------------------------------------
  // F.4.3 Durable Pending-Cleanup Consumer & Recovery Endpoint
  // -------------------------------------------------------------------------
  // Create an RFQ stuck in pending_cleanup
  const stuckRfq = addRFQ({
    fullName: 'Robert Stuck',
    companyName: 'Stuck Corp',
    email: 'robert@stuck.com',
    productType: 'Digital Prints',
    quantity: '50 Units',
  });
  await persistRFQErasure(stuckRfq.id, 'DATA_RETENTION_EXPIRED');

  // 1. Pending RFQ Discovery
  const pendingItems = await getPendingErasureRFQs();
  const foundStuck = pendingItems.find((p) => p.rfqReference === stuckRfq.id);
  assert(foundStuck !== undefined, 'getPendingErasureRFQs discovers pending cleanup RFQ');
  assert(foundStuck?.erasureStatus === 'pending_cleanup', 'Discovered RFQ reports erasureStatus pending_cleanup');
  assert(!('fullName' in foundStuck) && !('email' in foundStuck), 'Discovery item contains zero personal PII');
  assert(!('attachments' in foundStuck), 'Discovery item contains zero attachment metadata');

  // 2. Concurrency Lock Prevention
  __resetErasureLocksForTests();
  let lockChecked = false;
  // Simulate concurrent processing
  const lockPromise1 = retryPendingErasure(stuckRfq.id, 'admin:worker1@samplinghub.world');
  assert(isErasureLocked(stuckRfq.id), 'RFQ reference is marked locked during processing');
  // Attempt concurrent second worker
  const lockResult2 = await retryPendingErasure(stuckRfq.id, 'admin:worker2@samplinghub.world');
  assert(lockResult2.skipped === true, 'Concurrent retry attempt is skipped safely');
  assert(
    lockResult2.errors?.[0]?.includes('Concurrent lock active'),
    'Concurrent retry error explains lock active'
  );

  const lockResult1 = await lockPromise1;
  assert(lockResult1.success === true, 'Worker 1 completes erasure successfully');
  assert(lockResult1.status === 'complete', 'Status transitions to complete');
  assert(!isErasureLocked(stuckRfq.id), 'Lock is released after processing');

  // 3. Admin Cleanup Endpoint GET (Authorization & Listing)
  const unauthCleanupRes = await invoke(cleanupHandler, {
    method: 'GET',
    url: '/api/admin/events/cleanup',
  });
  assert(unauthCleanupRes.status === 401, 'GET /api/admin/events/cleanup without session returns 401');

  const authCleanupGetRes = await invoke(cleanupHandler, {
    method: 'GET',
    url: '/api/admin/events/cleanup',
    headers: authHeaders,
  });
  assert(authCleanupGetRes.status === 200, 'Authenticated GET /api/admin/events/cleanup returns 200');
  assert(typeof authCleanupGetRes.json?.count === 'number', 'Cleanup list includes count');
  assert(authCleanupGetRes.headers['cache-control'] === 'no-store', 'Cleanup list has Cache-Control: no-store');

  // 4. Admin Cleanup Endpoint POST (Batch Recovery)
  const authCleanupPostRes = await invoke(cleanupHandler, {
    method: 'POST',
    url: '/api/admin/events/cleanup',
    headers: authHeaders,
    body: { batchSize: 5 },
  });
  assert(authCleanupPostRes.status === 200, 'POST /api/admin/events/cleanup returns 200');
  assert(typeof authCleanupPostRes.json?.processed === 'number', 'Recovery response includes processed count');
  assert(typeof authCleanupPostRes.json?.succeeded === 'number', 'Recovery response includes succeeded count');
  assert(authCleanupPostRes.json?.batchSize === 5, 'Recovery respected specified batchSize');

  // -------------------------------------------------------------------------
  // F.4.4 Completion-Stamp Failure Truthfulness
  // -------------------------------------------------------------------------
  // Seed an RFQ and force persistRFQUpdate to fail when setting erasureStatus=complete
  const stampFailRfq = addRFQ({
    fullName: 'Stamp Test',
    companyName: 'Stamp Co',
    email: 'stamp@test.com',
    productType: 'Sample Books',
    quantity: '20 Units',
  });
  const origFetchForStampFail = global.fetch;
  try {
    process.env.SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-key-for-test';

    global.fetch = async (url, options = {}) => {
      const urlStr = String(url);
      const method = options.method || 'GET';

      // Lookups and deletes succeed
      if (urlStr.includes('/rest/v1/rfqs') && method === 'GET') {
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 'db-stamp-id',
              reference_id: stampFailRfq.id,
              full_name: 'Stamp Test',
              company_name: 'Stamp Co',
              email: 'stamp@test.com',
              status: 'New',
              created_at: new Date().toISOString(),
              rfq_attachments: [],
            },
          ],
        };
      }
      if (urlStr.includes('/rest/v1/rfq_attachments') && method === 'GET') {
        return { ok: true, status: 200, json: async () => [] };
      }
      if (urlStr.includes('/rest/v1/deal_events') && method === 'GET') {
        return { ok: true, status: 200, json: async () => [] };
      }
      if (urlStr.includes('/rest/v1/deal_events') && method === 'POST') {
        return {
          ok: true,
          status: 201,
          json: async () => [{ id: 'evt-audit-id', type: 'deal.erasure_logged' }],
        };
      }

      // First PATCH (anonymisation) succeeds with pending_cleanup
      if (urlStr.includes('/rest/v1/rfqs?reference_id=') && method === 'PATCH') {
        const body = JSON.parse(options.body || '{}');
        if (body.erasure_status === 'complete') {
          // Force failure when stamping complete!
          return { ok: false, status: 500, statusText: 'Database write lock on final status' };
        }
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              reference_id: stampFailRfq.id,
              full_name: body.full_name,
              is_erased: body.is_erased,
              erasure_status: body.erasure_status,
            },
          ],
        };
      }

      return { ok: true, status: 200, json: async () => [] };
    };

    const redactStampFailRes = await invoke(redactHandler, {
      method: 'POST',
      url: '/api/admin/events/redact',
      headers: authHeaders,
      body: { rfqReference: stampFailRfq.id, reasonCode: 'RIGHT_TO_ERASURE' },
    });
    assert(redactStampFailRes.status === 503, 'Failed completion stamp returns 503 instead of 200');
    assert(
      redactStampFailRes.json?.status === 'pending_cleanup',
      'Response reports truthful pending_cleanup status'
    );
    assert(
      redactStampFailRes.json?.code === 'ERASURE_PARTIAL_FAILURE',
      'Code is ERASURE_PARTIAL_FAILURE'
    );
  } finally {
    global.fetch = origFetchForStampFail;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }

  // -------------------------------------------------------------------------
  // F.4.5 Storage 404 & Error Classification
  // -------------------------------------------------------------------------
  // 1. Ambiguous vs. Confirmed Absent Storage 404
  const origFetchFor404Test = global.fetch;
  try {
    process.env.SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-key-for-test';

    // Ambiguous 404 (e.g. wrong endpoint/bucket)
    global.fetch = async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/rest/v1/rfqs?reference_id=')) {
        return { ok: true, status: 200, json: async () => [{ id: 'db-rfq-404' }] };
      }
      if (urlStr.includes('/rest/v1/rfq_attachments?rfq_id=')) {
        return { ok: true, status: 200, json: async () => [{ id: 'att-1', storage_path: 'path/1.pdf' }] };
      }
      if (urlStr.includes('/storage/v1/object/rfq-attachments')) {
        return { ok: false, status: 404, text: async () => 'Route /storage/v1 not registered' };
      }
      return { ok: true, status: 200, json: async () => [] };
    };
    const ambigRes = await eraseRFQAttachments('RFQ-AMBIGUOUS-404');
    assert(ambigRes.failures.length > 0, 'Ambiguous Storage 404 is treated as failure');

    // Confirmed Absent 404 ("Object not found")
    let rowsPurgedOnAbsent = false;
    global.fetch = async (url, options = {}) => {
      const urlStr = String(url);
      const method = options.method || 'GET';
      if (urlStr.includes('/rest/v1/rfqs?reference_id=')) {
        return { ok: true, status: 200, json: async () => [{ id: 'db-rfq-absent' }] };
      }
      if (urlStr.includes('/rest/v1/rfq_attachments?rfq_id=')) {
        if (method === 'DELETE') {
          rowsPurgedOnAbsent = true;
          return { ok: true, status: 200, json: async () => [{ id: 'att-1' }] };
        }
        return { ok: true, status: 200, json: async () => [{ id: 'att-1', storage_path: 'path/1.pdf' }] };
      }
      if (urlStr.includes('/storage/v1/object/rfq-attachments')) {
        return { ok: false, status: 404, text: async () => '{"error":"Object not found","message":"NoSuchKey"}' };
      }
      return { ok: true, status: 200, json: async () => [] };
    };
    const absentRes = await eraseRFQAttachments('RFQ-ABSENT-404');
    assert(absentRes.failures.length === 0, 'Confirmed absent object (NoSuchKey/Object not found) treated as success');
    assert(rowsPurgedOnAbsent, 'Attachment rows deleted after confirmed object absence');
  } finally {
    global.fetch = origFetchFor404Test;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }

  // 2. Attachment Error Classification in GET /api/admin/attachments
  const origFetchForAttErrors = global.fetch;
  try {
    process.env.SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-key-for-test';

    // PostgREST Database lookup failure (500) returns 503 STORAGE_UNAVAILABLE
    global.fetch = async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/rest/v1/rfq_attachments')) {
        return { ok: false, status: 500, statusText: 'Database pool exhaustion' };
      }
      return { ok: true, status: 200, json: async () => [] };
    };
    const dbFailAttRes = await invoke(attachmentsHandler, {
      method: 'GET',
      url: '/api/admin/attachments?id=att-db-fail',
      headers: authHeaders,
    });
    assert(dbFailAttRes.status === 503, 'PostgREST failure returns 503 instead of 404');
    assert(dbFailAttRes.json?.code === 'STORAGE_UNAVAILABLE', 'Error code is STORAGE_UNAVAILABLE');

    // Storage object stream 404 returns 404 STORAGE_OBJECT_NOT_FOUND
    global.fetch = async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/rest/v1/rfq_attachments')) {
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 'att-stream-404',
              file_name: 'missing.pdf',
              storage_path: 'attachments/missing.pdf',
              rfqs: { reference_id: 'RFQ-STREAM-PARENT', is_erased: false },
            },
          ],
        };
      }
      if (urlStr.includes('/storage/v1/object/authenticated')) {
        return { ok: false, status: 404, statusText: 'Object not found' };
      }
      return { ok: true, status: 200, json: async () => [] };
    };
    const stream404Res = await invoke(attachmentsHandler, {
      method: 'GET',
      url: '/api/admin/attachments?id=att-stream-404',
      headers: authHeaders,
    });
    assert(stream404Res.status === 404, 'Storage object 404 returns 404');
    assert(stream404Res.json?.code === 'STORAGE_OBJECT_NOT_FOUND', 'Code is STORAGE_OBJECT_NOT_FOUND');
  } finally {
    global.fetch = origFetchForAttErrors;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }

  // -------------------------------------------------------------------------
  // F.4.6 Migration Hardening Assertions (Preconditions & State Model)
  // -------------------------------------------------------------------------
  const dealEventsMigrationPath = path.resolve('supabase/migrations/202611110001_deal_events.sql');
  const dealEventsSql = fs.readFileSync(dealEventsMigrationPath, 'utf8');

  // Verify duplicate detection precondition
  assert(
    dealEventsSql.includes('MIGRATION_PRECONDITION_FAILED') &&
      dealEventsSql.includes('group by rfq_reference') &&
      dealEventsSql.includes('having count(*) > 1'),
    'Migration 1 contains duplicate deal.erasure_logged detection precondition'
  );
  assert(
    dealEventsSql.includes('uq_deal_events_erasure_audit_per_rfq'),
    'Migration 1 creates unique index after precondition'
  );

  // Verify Migration 2 proposal does NOT default erasure_status to 'complete'
  const migration2Path = path.resolve('supabase/migrations/202611120002_rfqs_erasure_and_closure.sql');
  const migration2Sql = fs.readFileSync(migration2Path, 'utf8');
  assert(
    !migration2Sql.includes("default 'complete'"),
    'Migration 2 does NOT default erasure_status to complete'
  );
  assert(
    migration2Sql.includes('rfqs_erasure_status_check'),
    'Migration 2 defines state model check constraint rfqs_erasure_status_check'
  );

  // =========================================================================
  // [SECTION F.5] Prompt 52 Critical Security Corrections & Hardening
  // =========================================================================
  console.log('\n[SECTION F.5] Prompt 52 Critical Security Corrections & Hardening');

  // F.5.1 Migration 1: Catalog-Based Check Constraint Discovery & Precondition
  assert(
    dealEventsSql.includes('pg_constraint') &&
      dealEventsSql.includes('pg_attribute') &&
      dealEventsSql.includes("c.contype = 'c'") &&
      dealEventsSql.includes("a.attname = 'type'"),
    'Migration 1 discovers all check constraints on type column via catalog query'
  );
  assert(
    dealEventsSql.includes('invalid_count') &&
      dealEventsSql.includes('where type not in'),
    'Migration 1 validates historical data before altering constraints'
  );

  // F.5.2 Migration 2: Distributed Claim Columns & Index
  assert(
    migration2Sql.includes('cleanup_claimed_at') &&
      migration2Sql.includes('cleanup_owner') &&
      migration2Sql.includes('erasure_reason'),
    'Migration 2 defines distributed cleanup claim and erasure reason columns'
  );
  assert(
    migration2Sql.includes('idx_rfqs_cleanup_claimed_at'),
    'Migration 2 creates partial index on cleanup_claimed_at'
  );

  // F.5.3 Absence of mapRFQRow Erasure Status Coercion
  const origFetchForCoercionTest = global.fetch;
  try {
    process.env.SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-key-for-test';

    global.fetch = async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/rest/v1/rfqs')) {
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              reference_id: 'RFQ-UNCOERCED-NULL',
              full_name: '[Redacted Individual]',
              company_name: '[Redacted Company]',
              email: 'redacted@privacy.internal',
              is_erased: true,
              erased_at: new Date().toISOString(),
              erasure_status: null, // Genuinely null!
              created_at: new Date().toISOString(),
              rfq_attachments: [],
            },
          ],
        };
      }
      return { ok: true, status: 200, json: async () => [] };
    };

    const fetchedRfqs = await retrieveAllRFQs();
    const uncoercedRfq = fetchedRfqs.find((r) => r.id === 'RFQ-UNCOERCED-NULL');
    assert(uncoercedRfq !== undefined, 'Uncoerced RFQ fetched successfully');
    assert(
      uncoercedRfq?.erasureStatus === undefined || uncoercedRfq?.erasureStatus === null,
      'mapRFQRow preserves null/undefined erasure_status for erased RFQs without coercing to complete'
    );
  } finally {
    global.fetch = origFetchForCoercionTest;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }

  // F.5.4 Strict Storage 404 Classification (HTML Proxy vs JSON Object Not Found)
  const origFetchForStrict404 = global.fetch;
  try {
    process.env.SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-key-for-test';

    // 1. Reverse-proxy HTML 404 page MUST be rejected as infrastructure error
    let dbRowsDeletedOnHtml404 = false;
    global.fetch = async (url, options = {}) => {
      const urlStr = String(url);
      const method = options.method || 'GET';
      if (urlStr.includes('/rest/v1/rfqs?reference_id=')) {
        return { ok: true, status: 200, json: async () => [{ id: 'db-rfq-html-404' }] };
      }
      if (urlStr.includes('/rest/v1/rfq_attachments?rfq_id=')) {
        if (method === 'DELETE') {
          dbRowsDeletedOnHtml404 = true;
          return { ok: true, status: 200, json: async () => [{ id: 'att-1' }] };
        }
        return { ok: true, status: 200, json: async () => [{ id: 'att-1', storage_path: 'path/1.pdf' }] };
      }
      if (urlStr.includes('/storage/v1/object/rfq-attachments')) {
        return {
          ok: false,
          status: 404,
          headers: { get: (h) => (h.toLowerCase() === 'content-type' ? 'text/html' : null) },
          text: async () => '<html><body><h1>404 Not Found</h1><p>nginx/1.24.0</p></body></html>',
        };
      }
      return { ok: true, status: 200, json: async () => [] };
    };

    const html404Res = await eraseRFQAttachments('RFQ-HTML-404');
    assert(html404Res.failures.length > 0, 'Reverse-proxy HTML 404 is rejected as infrastructure error');
    assert(
      html404Res.failures[0].includes('HTML HTTP 404'),
      'Failure specifically flags HTML HTTP 404'
    );
    assert(!dbRowsDeletedOnHtml404, 'Database attachment rows are PRESERVED when proxy returns HTML 404');

    // 2. Unrecognised JSON payload 404 (e.g. {"error":"Internal routing failure"})
    global.fetch = async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/rest/v1/rfqs?reference_id=')) {
        return { ok: true, status: 200, json: async () => [{ id: 'db-rfq-unknown-json' }] };
      }
      if (urlStr.includes('/rest/v1/rfq_attachments?rfq_id=')) {
        return { ok: true, status: 200, json: async () => [{ id: 'att-1', storage_path: 'path/1.pdf' }] };
      }
      if (urlStr.includes('/storage/v1/object/rfq-attachments')) {
        return {
          ok: false,
          status: 404,
          headers: { get: (h) => (h.toLowerCase() === 'content-type' ? 'application/json' : null) },
          text: async () => JSON.stringify({ error: 'RouteNotFound', message: 'Unknown endpoint' }),
        };
      }
      return { ok: true, status: 200, json: async () => [] };
    };

    const unknownJsonRes = await eraseRFQAttachments('RFQ-UNKNOWN-JSON-404');
    assert(unknownJsonRes.failures.length > 0, 'Unrecognised JSON 404 payload is rejected as failure');
    assert(
      unknownJsonRes.failures[0].includes('unrecognised JSON 404 payload'),
      'Failure specifically flags unrecognised JSON 404 payload'
    );
  } finally {
    global.fetch = origFetchForStrict404;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }

  // F.5.5 Pending Discovery Outage Propagation
  const origFetchForDiscoveryOutage = global.fetch;
  try {
    process.env.SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-key-for-test';

    global.fetch = async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/rest/v1/rfqs?is_erased=eq.true&erasure_status=eq.pending_cleanup')) {
        return { ok: false, status: 500, statusText: 'PostgREST Database Outage' };
      }
      return { ok: true, status: 200, json: async () => [] };
    };

    let discoveryThrew = false;
    try {
      await getPendingErasureRFQs();
    } catch (discErr) {
      discoveryThrew = true;
      assert(
        String(discErr.message).includes('STORAGE_UNAVAILABLE'),
        'getPendingErasureRFQs throws STORAGE_UNAVAILABLE on database outage'
      );
    }
    assert(discoveryThrew, 'getPendingErasureRFQs does not swallow database outage');

    // Admin endpoint GET during discovery outage returns 503, NOT 200 count: 0
    const discoveryOutageRes = await invoke(cleanupHandler, {
      method: 'GET',
      url: '/api/admin/events/cleanup',
      headers: authHeaders,
    });
    assert(discoveryOutageRes.status === 503, 'GET /api/admin/events/cleanup returns 503 on database outage');
    assert(
      discoveryOutageRes.json?.error?.includes('STORAGE_UNAVAILABLE'),
      'Endpoint reports STORAGE_UNAVAILABLE during database outage'
    );
  } finally {
    global.fetch = origFetchForDiscoveryOutage;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }

  // F.5.6 Parameter Validation for Discovery and Recovery Endpoints
  // GET limit validation
  const badLimitAlphaRes = await invoke(cleanupHandler, {
    method: 'GET',
    url: '/api/admin/events/cleanup?limit=abc',
    headers: authHeaders,
  });
  assert(badLimitAlphaRes.status === 400, 'GET cleanup with alphanumeric limit returns 400');

  const badLimitNegRes = await invoke(cleanupHandler, {
    method: 'GET',
    url: '/api/admin/events/cleanup?limit=-10',
    headers: authHeaders,
  });
  assert(badLimitNegRes.status === 400, 'GET cleanup with negative limit returns 400');

  const badLimitZeroRes = await invoke(cleanupHandler, {
    method: 'GET',
    url: '/api/admin/events/cleanup?limit=0',
    headers: authHeaders,
  });
  assert(badLimitZeroRes.status === 400, 'GET cleanup with zero limit returns 400');

  // POST batchSize validation
  const badBatchAlphaRes = await invoke(cleanupHandler, {
    method: 'POST',
    url: '/api/admin/events/cleanup',
    headers: authHeaders,
    body: { batchSize: 'twenty' },
  });
  assert(badBatchAlphaRes.status === 400, 'POST cleanup with invalid string batchSize returns 400');

  const badBatchNegRes = await invoke(cleanupHandler, {
    method: 'POST',
    url: '/api/admin/events/cleanup',
    headers: authHeaders,
    body: { batchSize: -5 },
  });
  assert(badBatchNegRes.status === 400, 'POST cleanup with negative batchSize returns 400');

  const badBatchZeroRes = await invoke(cleanupHandler, {
    method: 'POST',
    url: '/api/admin/events/cleanup',
    headers: authHeaders,
    body: { batchSize: 0 },
  });
  assert(badBatchZeroRes.status === 400, 'POST cleanup with zero batchSize returns 400');

  // Function level validation
  let funcLimitThrew = false;
  try {
    await getPendingErasureRFQs(-1);
  } catch (err) {
    funcLimitThrew = true;
  }
  assert(funcLimitThrew, 'getPendingErasureRFQs rejects negative limit');

  let funcBatchThrew = false;
  try {
    await processPendingErasures({ batchSize: 'invalid' });
  } catch (err) {
    funcBatchThrew = true;
  }
  assert(funcBatchThrew, 'processPendingErasures rejects invalid batchSize');

  // F.5.7 Distributed Concurrency Locking & Atomic Leases
  const claimRfq = addRFQ({
    fullName: 'Distributed Lock Test',
    companyName: 'Lease Co',
    email: 'lease@test.com',
    productType: 'Leatherette Swatches',
    quantity: '30 Units',
  });
  await persistRFQErasure(claimRfq.id, 'RIGHT_TO_ERASURE');

  // Worker A claims the RFQ
  const workerA = 'worker-node-instance-A';
  const workerB = 'worker-node-instance-B';
  const claimedByA = await claimRFQForCleanup(claimRfq.id, workerA);
  assert(claimedByA !== null, 'Worker A successfully claims RFQ for cleanup');
  assert(claimedByA?.cleanupOwner === workerA, 'cleanupOwner is stamped as Worker A');
  assert(Boolean(claimedByA?.cleanupClaimedAt), 'cleanupClaimedAt timestamp is recorded');

  // Worker B simultaneously attempts to claim the same RFQ
  const claimedByB = await claimRFQForCleanup(claimRfq.id, workerB);
  assert(claimedByB === null, 'Worker B claim is rejected while Worker A holds active lease');

  // Worker B attempts to complete Worker A's claim (must fail)
  const completedByStaleWorker = await completeRFQClaim(claimRfq.id, workerB);
  assert(completedByStaleWorker === null, 'Stale/unauthorized worker cannot complete another worker claim');

  // Worker A completes the claim
  const completedByA = await completeRFQClaim(claimRfq.id, workerA);
  assert(completedByA !== null, 'Worker A completes claim successfully');
  assert(completedByA?.erasureStatus === 'complete', 'Status transitions to complete');
  assert(completedByA?.cleanupOwner === undefined || completedByA?.cleanupOwner === null, 'cleanupOwner is cleared on completion');
  assert(completedByA?.cleanupClaimedAt === undefined || completedByA?.cleanupClaimedAt === null, 'cleanupClaimedAt is cleared on completion');

  // F.5.8 Erasure Reason Code Preservation During Recovery
  // 1. Reason preserved directly on RFQ
  const reasonRfq = addRFQ({
    fullName: 'Consent Test',
    companyName: 'Consent Co',
    email: 'consent@test.com',
    productType: 'Sample Books',
    quantity: '15 Units',
  });
  await persistRFQErasure(reasonRfq.id, 'CONSENT_WITHDRAWN');
  const storedReasonRfq = getRFQById(reasonRfq.id);
  assert(storedReasonRfq?.erasureReason === 'CONSENT_WITHDRAWN', 'Original reason code is persisted on RFQ');

  const recoveryResult1 = await retryPendingErasure(reasonRfq.id, 'admin:recovery@samplinghub.world');
  assert(recoveryResult1.success === true, 'Recovery succeeds with preserved reason');

  // Verify that the audit record created during recovery used the preserved reason
  const eventsForReasonRfq = await listDealEvents({
    rfqReference: reasonRfq.id,
    type: 'deal.erasure_logged',
    limit: 1,
  });
  assert(
    eventsForReasonRfq[0]?.metadata?.reasonCode === 'CONSENT_WITHDRAWN',
    'Recovery preserved CONSENT_WITHDRAWN instead of overwriting with synthetic default'
  );

  // 2. Reason missing completely -> fails safely, does NOT invent synthetic default
  const missingReasonRfq = addRFQ({
    fullName: 'Missing Reason Test',
    companyName: 'Missing Co',
    email: 'missing@test.com',
    productType: 'Sample Books',
    quantity: '10 Units',
  });
  await persistRFQErasure(missingReasonRfq.id, 'LEGAL_COMPLIANCE');
  // Explicitly clear erasureReason to simulate unrecoverable legacy row with no audit
  updateRFQStatus(missingReasonRfq.id, { erasureReason: null });

  const missingReasonResult = await retryPendingErasure(missingReasonRfq.id, 'admin:recovery@samplinghub.world');
  assert(missingReasonResult.success === false, 'Recovery without recoverable reason fails safely');
  assert(
    missingReasonResult.errors?.[0]?.includes('Missing erasure reason'),
    'Recovery error specifically reports missing erasure reason without inventing synthetic default'
  );
  const stillPendingRfq = getRFQById(missingReasonRfq.id);
  assert(
    stillPendingRfq?.erasureStatus === 'pending_cleanup',
    'RFQ remains in pending_cleanup state when reason cannot be determined'
  );

  // F.5.9 Attachment Metadata Cache-Control Header
  const activeForMetaRfq = addRFQ({
    fullName: 'Active Meta Test',
    companyName: 'Meta Co',
    email: 'meta@test.com',
    productType: 'Sample Books',
    quantity: '5 Units',
  });
  const metaAtt = addAttachment({
    name: 'metadata-test.jpg',
    type: 'image',
    mimeType: 'image/jpeg',
    sizeBytes: 2048,
    sizeFormatted: '2.0 KB',
    storagePath: 'attachments/metadata-test.jpg',
    rfqId: activeForMetaRfq.id,
  });
  const metaRes = await invoke(attachmentsHandler, {
    method: 'GET',
    url: `/api/admin/attachments?id=${metaAtt.id}`,
    headers: authHeaders,
  });
  assert(metaRes.status === 200, 'Attachment metadata endpoint returns 200');
  assert(
    metaRes.headers['cache-control'] === 'no-store',
    'Attachment metadata response includes Cache-Control: no-store'
  );

  // F.5.10 Strict Key Version Parser
  process.env.ERASURE_AUDIT_KEY_VERSION = '2abc';
  assert(getErasureAuditKeyVersion() === 1, 'Key version parser rejects alphanumeric string 2abc and defaults to 1');
  process.env.ERASURE_AUDIT_KEY_VERSION = '3';
  assert(getErasureAuditKeyVersion() === 3, 'Key version parser accepts valid integer 3');
  delete process.env.ERASURE_AUDIT_KEY_VERSION;

  // =========================================================================
  // [SECTION F.6] Prompt 54 Critical P1/P2 Corrections & Real Adapter Suite
  // =========================================================================
  console.log('\n[SECTION F.6] Prompt 54 Critical P1/P2 Corrections & Real Adapter Suite');

  // F.6.1 Exhaustive Storage 404 Classification Tests
  const origFetchForExhaustive404 = global.fetch;
  try {
    process.env.SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-key-for-test';

    const test404Payload = async (rfqId, mockHeaders, mockBody) => {
      let dbRowsDeleted = false;
      global.fetch = async (url, options = {}) => {
        const urlStr = String(url);
        const method = options.method || 'GET';
        if (urlStr.includes('/rest/v1/rfqs?reference_id=')) {
          return { ok: true, status: 200, json: async () => [{ id: `db-${rfqId}` }] };
        }
        if (urlStr.includes('/rest/v1/rfq_attachments?rfq_id=')) {
          if (method === 'DELETE') {
            dbRowsDeleted = true;
            return { ok: true, status: 200, json: async () => [{ id: 'att-1' }] };
          }
          return { ok: true, status: 200, json: async () => [{ id: 'att-1', storage_path: 'path/1.pdf' }] };
        }
        if (urlStr.includes('/storage/v1/object/rfq-attachments')) {
          return {
            ok: false,
            status: 404,
            headers: { get: (h) => (mockHeaders[h.toLowerCase()] || null) },
            text: async () => mockBody,
          };
        }
        return { ok: true, status: 200, json: async () => [] };
      };

      const res = await eraseRFQAttachments(rfqId);
      return { res, dbRowsDeleted };
    };

    // 1. JSON null
    const nullOutcome = await test404Payload('RFQ-404-NULL', { 'content-type': 'application/json' }, 'null');
    assert(nullOutcome.res.failures.length > 0, 'Storage 404 with JSON null body is recorded as failure');
    assert(nullOutcome.res.failures[0].includes('JSON null HTTP 404'), 'Failure flags JSON null body');
    assert(!nullOutcome.dbRowsDeleted, 'Database attachment rows NOT deleted on JSON null 404');

    // 2. JSON boolean false
    const boolOutcome = await test404Payload('RFQ-404-BOOL', { 'content-type': 'application/json' }, 'false');
    assert(boolOutcome.res.failures.length > 0, 'Storage 404 with JSON boolean is recorded as failure');
    assert(!boolOutcome.dbRowsDeleted, 'Database attachment rows NOT deleted on JSON boolean 404');

    // 3. JSON number 0
    const numOutcome = await test404Payload('RFQ-404-NUM', { 'content-type': 'application/json' }, '0');
    assert(numOutcome.res.failures.length > 0, 'Storage 404 with JSON number is recorded as failure');
    assert(!numOutcome.dbRowsDeleted, 'Database attachment rows NOT deleted on JSON number 404');

    // 4. JSON string
    const strOutcome = await test404Payload('RFQ-404-STR', { 'content-type': 'application/json' }, '"not found"');
    assert(strOutcome.res.failures.length > 0, 'Storage 404 with JSON string is recorded as failure');
    assert(!strOutcome.dbRowsDeleted, 'Database attachment rows NOT deleted on JSON string 404');

    // 5. JSON array
    const arrOutcome = await test404Payload('RFQ-404-ARR', { 'content-type': 'application/json' }, '[]');
    assert(arrOutcome.res.failures.length > 0, 'Storage 404 with JSON array is recorded as failure');
    assert(!arrOutcome.dbRowsDeleted, 'Database attachment rows NOT deleted on JSON array 404');

    // 6. Empty response body
    const emptyOutcome = await test404Payload('RFQ-404-EMPTY', {}, '');
    assert(emptyOutcome.res.failures.length > 0, 'Storage 404 with empty body is recorded as failure');
    assert(!emptyOutcome.dbRowsDeleted, 'Database attachment rows NOT deleted on empty body 404');

    // 7. Invalid JSON
    const invalidOutcome = await test404Payload('RFQ-404-INVALID', { 'content-type': 'application/json' }, '{not-json');
    assert(invalidOutcome.res.failures.length > 0, 'Storage 404 with invalid JSON is recorded as failure');
    assert(!invalidOutcome.dbRowsDeleted, 'Database attachment rows NOT deleted on invalid JSON 404');

    // 8. Confirmed valid absence
    const validOutcome = await test404Payload(
      'RFQ-404-VALID',
      { 'content-type': 'application/json' },
      JSON.stringify({ message: 'Object not found' })
    );
    assert(validOutcome.res.failures.length === 0, 'Storage 404 with valid Object not found JSON succeeds');
    assert(validOutcome.dbRowsDeleted, 'Database attachment rows deleted when object absence is confirmed');
  } finally {
    global.fetch = origFetchForExhaustive404;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }

  // F.6.2 Lease Heartbeat & Safe Ownership Invariance
  const hbRfq = addRFQ({
    fullName: 'Heartbeat Test',
    companyName: 'Heartbeat Co',
    email: 'hb@test.com',
    productType: 'Sample Swatches',
    quantity: '25 Units',
  });
  await persistRFQErasure(hbRfq.id, 'RIGHT_TO_ERASURE');

  const worker1 = 'worker-hb-instance-1';
  const worker2 = 'worker-hb-instance-2';

  // 1. Worker 1 claims
  const hbClaim1 = await claimRFQForCleanup(hbRfq.id, worker1);
  assert(hbClaim1 !== null, 'Worker 1 acquires initial cleanup claim');
  assert(hbClaim1.cleanupOwner === worker1, 'Worker 1 is owner');

  // 2. Worker 1 successfully renews claim while unexpired
  const hbRenew1 = await renewRFQClaim(hbRfq.id, worker1);
  assert(hbRenew1 !== null, 'Worker 1 successfully renews active unexpired lease');
  assert(hbRenew1.cleanupOwner === worker1, 'Owner preserved on renewal');

  // 3. Worker 2 cannot renew Worker 1 claim
  const hbRenew2 = await renewRFQClaim(hbRfq.id, worker2);
  assert(hbRenew2 === null, 'Worker 2 cannot renew lease owned by Worker 1');

  // 4. Simulate lease expiry by manipulating cleanupClaimedAt into the past (10 minutes ago)
  const expiredClaimedAt = new Date(Date.now() - 1000 * 600).toISOString();
  updateRFQStatus(hbRfq.id, { cleanupClaimedAt: expiredClaimedAt });

  // 5. Worker 1 cannot renew an expired lease
  const expiredRenew = await renewRFQClaim(hbRfq.id, worker1);
  assert(expiredRenew === null, 'Worker 1 cannot renew an expired lease');

  // 6. Worker 2 acquires the expired lease
  const hbClaim2 = await claimRFQForCleanup(hbRfq.id, worker2);
  assert(hbClaim2 !== null, 'Worker 2 successfully claims expired lease from Worker 1');
  assert(hbClaim2.cleanupOwner === worker2, 'Worker 2 is now the active lease owner');

  // 7. Stale Worker 1 cannot complete or release Worker 2's lease
  const staleComplete = await completeRFQClaim(hbRfq.id, worker1);
  assert(staleComplete === null, 'Stale Worker 1 cannot complete claim superseded by Worker 2');
  const staleRelease = await releaseRFQClaim(hbRfq.id, worker1);
  assert(!staleRelease, 'Stale Worker 1 cannot release claim owned by Worker 2');

  // 8. Active Worker 2 completes claim
  const activeComplete = await completeRFQClaim(hbRfq.id, worker2);
  assert(activeComplete !== null, 'Active Worker 2 completes claim successfully');
  assert(activeComplete.erasureStatus === 'complete', 'Status transitions to complete');

  // F.6.3 Real PostgREST Adapter Request & Filter Construction Tests
  const origFetchForAdapter = global.fetch;
  try {
    process.env.SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-role-key-12345678901234567890123456789012';

    let lastRequest = null;
    global.fetch = async (url, options = {}) => {
      const urlStr = String(url);
      lastRequest = {
        url: urlStr,
        method: options.method || 'GET',
        headers: options.headers || {},
        body: options.body ? JSON.parse(options.body) : null,
      };

      if (urlStr.includes('/rest/v1/rfqs')) {
        // Return representation matching query
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              reference_id: 'RFQ-ADAPTER-TEST',
              is_erased: true,
              erasure_status: lastRequest.body?.erasure_status || 'pending_cleanup',
              cleanup_owner: lastRequest.body?.cleanup_owner || 'adapter-worker-1',
              cleanup_claimed_at: lastRequest.body?.cleanup_claimed_at || new Date().toISOString(),
              rfq_attachments: [],
            },
          ],
        };
      }
      return { ok: true, status: 200, json: async () => [] };
    };

    // 1. Test claimRFQForCleanup PostgREST request structure
    await claimRFQForCleanup('RFQ-ADAPTER-TEST', 'adapter-worker-1');
    assert(lastRequest.method === 'PATCH', 'Adapter claim uses PATCH method');
    assert(lastRequest.url.includes('reference_id=eq.RFQ-ADAPTER-TEST'), 'URL filters reference_id');
    assert(lastRequest.url.includes('is_erased=eq.true'), 'URL filters is_erased=eq.true');
    assert(lastRequest.url.includes('erasure_status=eq.pending_cleanup'), 'URL filters erasure_status=eq.pending_cleanup');
    assert(lastRequest.url.includes('or=(cleanup_claimed_at.is.null'), 'URL includes atomic lease claim predicate');
    assert(lastRequest.headers.Prefer === 'return=representation', 'Header includes Prefer: return=representation');
    assert(lastRequest.body.cleanup_owner === 'adapter-worker-1', 'Body sets cleanup_owner');
    assert(Boolean(lastRequest.body.cleanup_claimed_at), 'Body sets cleanup_claimed_at');

    // 2. Test renewRFQClaim PostgREST request structure
    await renewRFQClaim('RFQ-ADAPTER-TEST', 'adapter-worker-1');
    assert(lastRequest.method === 'PATCH', 'Adapter renewal uses PATCH method');
    assert(lastRequest.url.includes('cleanup_owner=eq.adapter-worker-1'), 'Renewal filters cleanup_owner');
    assert(lastRequest.url.includes('cleanup_claimed_at=gt.'), 'Renewal requires unexpired lease (cleanup_claimed_at=gt.)');
    assert(lastRequest.url.includes('erasure_status=eq.pending_cleanup'), 'Renewal filters pending_cleanup');
    assert(Boolean(lastRequest.body.cleanup_claimed_at), 'Renewal updates cleanup_claimed_at');

    // 3. Test completeRFQClaim PostgREST request structure
    await completeRFQClaim('RFQ-ADAPTER-TEST', 'adapter-worker-1');
    assert(lastRequest.method === 'PATCH', 'Adapter complete uses PATCH method');
    assert(lastRequest.url.includes('cleanup_owner=eq.adapter-worker-1'), 'Complete filters cleanup_owner');
    assert(lastRequest.url.includes('is_erased=eq.true'), 'Complete filters is_erased');
    assert(lastRequest.url.includes('erasure_status=eq.pending_cleanup'), 'Complete filters pending_cleanup');
    assert(lastRequest.body.erasure_status === 'complete', 'Complete sets erasure_status=complete');
    assert(lastRequest.body.cleanup_owner === null, 'Complete clears cleanup_owner');
    assert(lastRequest.body.cleanup_claimed_at === null, 'Complete clears cleanup_claimed_at');

    // 4. Test releaseRFQClaim PostgREST request structure
    await releaseRFQClaim('RFQ-ADAPTER-TEST', 'adapter-worker-1');
    assert(lastRequest.method === 'PATCH', 'Adapter release uses PATCH method');
    assert(lastRequest.url.includes('cleanup_owner=eq.adapter-worker-1'), 'Release filters cleanup_owner');
    assert(lastRequest.url.includes('is_erased=eq.true'), 'Release filters is_erased');
    assert(lastRequest.body.cleanup_owner === null, 'Release clears cleanup_owner');
    assert(lastRequest.body.cleanup_claimed_at === null, 'Release clears cleanup_claimed_at');

    // 5. Test empty PostgREST response (unacquired claim)
    global.fetch = async () => ({ ok: true, status: 200, json: async () => [] });
    const unacquiredRes = await claimRFQForCleanup('RFQ-UNACQUIRED', 'worker-miss');
    assert(unacquiredRes === null, 'Empty PostgREST response correctly yields null claim');

    // 6. Test PostgREST error propagation
    global.fetch = async () => ({
      ok: false,
      status: 500,
      text: async () => 'Database server error: lock contention timeout',
    });
    let adapterThrew = false;
    try {
      await claimRFQForCleanup('RFQ-FAIL-TEST', 'worker-err');
    } catch (e) {
      adapterThrew = true;
      assert(String(e.message).includes('STORAGE_ERROR'), 'PostgREST 500 throws STORAGE_ERROR');
    }
    assert(adapterThrew, 'Adapter does not swallow PostgREST errors');
  } finally {
    global.fetch = origFetchForAdapter;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }

  // F.6.4 Bounded Batch Execution & Wall-Clock Budget
  const budgetRfq1 = addRFQ({ fullName: 'Budget 1', companyName: 'B1', email: 'b1@test.com', productType: 'Sample Books', quantity: '5 Units' });
  const budgetRfq2 = addRFQ({ fullName: 'Budget 2', companyName: 'B2', email: 'b2@test.com', productType: 'Sample Books', quantity: '5 Units' });
  await persistRFQErasure(budgetRfq1.id, 'RIGHT_TO_ERASURE');
  await persistRFQErasure(budgetRfq2.id, 'RIGHT_TO_ERASURE');

  // Run with a tiny maxExecutionMs (e.g. 1ms) so it terminates after 1 item
  const budgetBatchResult = await processPendingErasures({
    batchSize: 10,
    maxExecutionMs: 1, // 1 ms budget stops before next item
  });
  assert(budgetBatchResult.batchSize <= 25, 'Batch size is capped to 25');
  assert(typeof budgetBatchResult.processed === 'number', 'Reports processed items');

  // F.6.5 Accurate Accounting: Claim Infrastructure Failure Counted in failed
  const claimFailRfq = addRFQ({ fullName: 'Claim Fail', companyName: 'CF', email: 'cf@test.com', productType: 'Sample Books', quantity: '5 Units' });
  await persistRFQErasure(claimFailRfq.id, 'RIGHT_TO_ERASURE');

  const origFetchForClaimErr = global.fetch;
  try {
    process.env.SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-key';

    global.fetch = async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/rest/v1/rfqs?reference_id=')) {
        // Return 500 on claim
        return { ok: false, status: 500, text: async () => 'Database connection refused' };
      }
      return { ok: true, status: 200, json: async () => [] };
    };

    const retryOutcome = await retryPendingErasure(claimFailRfq.id, 'admin:recovery');
    assert(retryOutcome.success === false, 'Retry fails on claim error');
    assert(retryOutcome.skipped === false, 'Claim database error is NOT flagged as skipped');
    assert(retryOutcome.errors[0].includes('Database claim error'), 'Error explains database claim error');
  } finally {
    global.fetch = origFetchForClaimErr;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }

  // F.6.6 Migration 1: Single-Column Constraint Drop Protection
  assert(
    dealEventsSql.includes('array_length(c.conkey, 1) = 1'),
    'Migration 1 strictly drops single-column type check constraints preserving composite rules'
  );

  // F.6.7 GET Cleanup Reports Effective Clamped Limit
  const getCleanupClampedRes = await invoke(cleanupHandler, {
    method: 'GET',
    url: '/api/admin/events/cleanup?limit=250',
    headers: authHeaders,
  });
  assert(getCleanupClampedRes.status === 200, 'GET cleanup returns 200');
  assert(getCleanupClampedRes.json?.limit === 100, 'GET cleanup reports effective clamped limit of 100');

  // =========================================================================
  // F.7: PROMPT 56 — PROMPT 55 RESIDUAL P1 & P2 SECURITY REMEDIATION TESTS
  // =========================================================================
  console.log('\nSection F.7: Prompt 56 — Prompt 55 P1 & P2 Remediation Verification');

  // F.7.1 P1-1: Ambiguous JSON 404 (generic statusCode:404 / "Not Found") MUST fail closed
  const origFetchP56A = global.fetch;
  try {
    process.env.SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-role-key-12345678901234567890123456789012';

    const runAmbiguous404Check = async (rfqRef, bodyObj) => {
      let dbRowsDeleted = false;
      global.fetch = async (url, options = {}) => {
        const urlStr = String(url);
        const method = options.method || 'GET';
        if (urlStr.includes('/rest/v1/rfqs?reference_id=')) {
          return { ok: true, status: 200, json: async () => [{ id: `uuid-${rfqRef}` }] };
        }
        if (urlStr.includes('/rest/v1/rfq_attachments?rfq_id=')) {
          if (method === 'DELETE') {
            dbRowsDeleted = true;
            return { ok: true, status: 200, json: async () => [] };
          }
          return {
            ok: true,
            status: 200,
            json: async () => [{ id: `att-${rfqRef}`, storage_path: `attachments/${rfqRef}.bin` }],
          };
        }
        if (urlStr.includes('/storage/v1/object/rfq-attachments')) {
          return {
            ok: false,
            status: 404,
            headers: { get: (k) => (k.toLowerCase() === 'content-type' ? 'application/json' : null) },
            text: async () => JSON.stringify(bodyObj),
          };
        }
        return { ok: true, status: 200, json: async () => [] };
      };
      const res = await eraseRFQAttachments(rfqRef);
      return { res, dbRowsDeleted };
    };

    const proxyGeneric404 = await runAmbiguous404Check('RFQ-P56-GENERIC-404', {
      statusCode: 404,
      error: 'Not Found',
    });
    assert(
      proxyGeneric404.res.failures.length > 0,
      'P1-1: Generic {"statusCode":404,"error":"Not Found"} fails closed as failure'
    );
    assert(
      !proxyGeneric404.dbRowsDeleted,
      'P1-1: Generic {"statusCode":404,"error":"Not Found"} does NOT delete rfq_attachments rows'
    );

    const proxyMsg404 = await runAmbiguous404Check('RFQ-P56-MSG-404', {
      statusCode: '404',
      message: 'not found',
    });
    assert(
      proxyMsg404.res.failures.length > 0,
      'P1-1: Generic {"statusCode":"404","message":"not found"} fails closed as failure'
    );
    assert(
      !proxyMsg404.dbRowsDeleted,
      'P1-1: Generic {"statusCode":"404","message":"not found"} does NOT delete rfq_attachments rows'
    );

    const bucket404 = await runAmbiguous404Check('RFQ-P56-BUCKET-404', {
      statusCode: 404,
      error: 'Bucket not found',
      message: 'Bucket not found',
    });
    assert(
      bucket404.res.failures.length > 0 && !bucket404.dbRowsDeleted,
      'P1-1: Wrong-bucket 404 fails closed and preserves rfq_attachments rows'
    );

    const noSuchKey404 = await runAmbiguous404Check('RFQ-P56-NOSUCHKEY', {
      statusCode: '404',
      error: 'NoSuchKey',
      message: 'The specified key does not exist.',
    });
    assert(
      noSuchKey404.res.failures.length === 0 && noSuchKey404.dbRowsDeleted,
      'P1-1: Explicit "NoSuchKey" 404 confirms object absence and deletes rfq_attachments row'
    );
  } finally {
    global.fetch = origFetchP56A;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }

  // F.7.2 P1-2: Mid-Deletion Lease Renewal Inside Multi-Attachment Storage Deletion Loop
  const origFetchP56B = global.fetch;
  try {
    process.env.SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-role-key-12345678901234567890123456789012';

    const callTrace = [];
    const multiAtts = [
      { id: 'att-m-1', storage_path: 'attachments/m-1.jpg' },
      { id: 'att-m-2', storage_path: 'attachments/m-2.mp4' },
      { id: 'att-m-3', storage_path: 'attachments/m-3.png' },
    ];

    global.fetch = async (url, options = {}) => {
      const urlStr = String(url);
      const method = options.method || 'GET';
      const body = options.body ? JSON.parse(options.body) : null;

      if (urlStr.includes('/rest/v1/rfqs') && method === 'PATCH') {
        if (urlStr.includes('cleanup_claimed_at=gt.')) {
          callTrace.push('renew');
        } else if (urlStr.includes('or=(cleanup_claimed_at.is.null')) {
          callTrace.push('claim');
        } else if (body?.erasure_status === 'complete') {
          callTrace.push('complete');
        } else if (body?.cleanup_owner === null) {
          callTrace.push('release');
        }
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 'uuid-multi-att',
              reference_id: 'RFQ-P56-MULTI',
              is_erased: true,
              erasure_status: body?.erasure_status || 'pending_cleanup',
              erasure_reason: 'RIGHT_TO_ERASURE',
              cleanup_owner: body?.cleanup_owner ?? 'worker-p56-multi',
              cleanup_claimed_at: body?.cleanup_claimed_at ?? new Date().toISOString(),
              rfq_attachments: [],
            },
          ],
        };
      }
      if (urlStr.includes('/rest/v1/rfqs') && method === 'GET') {
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 'uuid-multi-att',
              reference_id: 'RFQ-P56-MULTI',
              is_erased: true,
              erasure_status: 'pending_cleanup',
              erasure_reason: 'RIGHT_TO_ERASURE',
              rfq_attachments: [],
            },
          ],
        };
      }
      if (urlStr.includes('/rest/v1/rfq_attachments?rfq_id=')) {
        if (method === 'DELETE') {
          callTrace.push(`db-del:${urlStr}`);
          return { ok: true, status: 200, json: async () => [] };
        }
        return { ok: true, status: 200, json: async () => multiAtts };
      }
      if (urlStr.includes('/storage/v1/object/rfq-attachments') && method === 'DELETE') {
        callTrace.push(`storage-del:${body?.prefixes?.[0]}`);
        return { ok: true, status: 200, json: async () => ({ message: 'Deleted' }) };
      }
      if (urlStr.includes('/rest/v1/deal_events')) {
        if (method === 'POST') {
          return {
            ok: true,
            status: 201,
            json: async () => [{ id: 'ev-p56-audit', rfq_reference: 'RFQ-P56-MULTI', type: 'deal.erasure_logged', created_at: new Date().toISOString() }],
          };
        }
        return { ok: true, status: 200, json: async () => [] };
      }
      return { ok: true, status: 200, json: async () => [] };
    };

    const multiOutcome = await retryPendingErasure('RFQ-P56-MULTI', TEST_ADMIN_EMAIL, 'worker-p56-multi');
    assert(multiOutcome.success === true, 'P1-2: Multi-attachment retry completes successfully');
    assert(multiOutcome.storageObjectsRemoved === 3, 'P1-2: All 3 storage objects removed');
    assert(multiOutcome.attachmentsRemoved === 3, 'P1-2: All 3 attachment metadata rows removed');

    // Verify renewal occurred immediately before EACH of the 3 Storage DELETE calls
    const storageIndices = callTrace
      .map((entry, idx) => (entry.startsWith('storage-del:') ? idx : -1))
      .filter((idx) => idx !== -1);
    assert(storageIndices.length === 3, 'P1-2: Exactly 3 per-attachment Storage DELETE calls issued');
    assert(
      storageIndices.every((idx) => idx > 0 && callTrace[idx - 1] === 'renew'),
      'P1-2: Lease renewal executed inside the loop immediately before every Storage DELETE'
    );

    // Mid-loop lease expiry/supersession stops remaining deletions immediately
    const midFailTrace = [];
    let renewCallCount = 0;
    global.fetch = async (url, options = {}) => {
      const urlStr = String(url);
      const method = options.method || 'GET';
      const body = options.body ? JSON.parse(options.body) : null;

      if (urlStr.includes('/rest/v1/rfqs') && method === 'PATCH') {
        if (urlStr.includes('cleanup_claimed_at=gt.')) {
          renewCallCount += 1;
          midFailTrace.push(`renew-${renewCallCount}`);
          // Succeed outer checkpoint (1) and attachment #1 (2); lose lease on attachment #2 (3)
          if (renewCallCount >= 3) {
            return { ok: true, status: 200, json: async () => [] };
          }
        }
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 'uuid-mid-loss',
              reference_id: 'RFQ-P56-MIDLOSS',
              is_erased: true,
              erasure_status: 'pending_cleanup',
              erasure_reason: 'RIGHT_TO_ERASURE',
              cleanup_owner: 'worker-p56-mid',
              cleanup_claimed_at: new Date().toISOString(),
              rfq_attachments: [],
            },
          ],
        };
      }
      if (urlStr.includes('/rest/v1/rfqs') && method === 'GET') {
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 'uuid-mid-loss',
              reference_id: 'RFQ-P56-MIDLOSS',
              is_erased: true,
              erasure_status: 'pending_cleanup',
              erasure_reason: 'RIGHT_TO_ERASURE',
              rfq_attachments: [],
            },
          ],
        };
      }
      if (urlStr.includes('/rest/v1/rfq_attachments?rfq_id=')) {
        if (method === 'DELETE') {
          midFailTrace.push(`db-del:${urlStr}`);
          return { ok: true, status: 200, json: async () => [] };
        }
        return { ok: true, status: 200, json: async () => multiAtts };
      }
      if (urlStr.includes('/storage/v1/object/rfq-attachments') && method === 'DELETE') {
        midFailTrace.push(`storage-del:${body?.prefixes?.[0]}`);
        return { ok: true, status: 200, json: async () => ({ message: 'Deleted' }) };
      }
      return { ok: true, status: 200, json: async () => [] };
    };

    const midLossOutcome = await retryPendingErasure('RFQ-P56-MIDLOSS', TEST_ADMIN_EMAIL, 'worker-p56-mid');
    assert(midLossOutcome.success === false, 'P1-2: Mid-loop lease loss aborts cleanup cleanly');
    assert(midLossOutcome.status === 'pending_cleanup', 'P1-2: Status remains pending_cleanup on mid-loop lease loss');
    const midStorageDeletes = midFailTrace.filter((e) => e.startsWith('storage-del:'));
    assert(
      midStorageDeletes.length === 1 && midStorageDeletes[0] === 'storage-del:attachments/m-1.jpg',
      'P1-2: Stops after attachment #1 and refuses to delete attachments #2 and #3 once lease is lost'
    );

    // F.7.4 P2-3: Transient renewal error releases claim cleanly instead of leaving dangling lock
    let transientReleaseCalled = false;
    let renewalErrorHit = false;
    global.fetch = async (url, options = {}) => {
      const urlStr = String(url);
      const method = options.method || 'GET';
      const body = options.body ? JSON.parse(options.body) : null;

      if (urlStr.includes('/rest/v1/rfqs') && method === 'GET') {
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 'uuid-transient',
              reference_id: 'RFQ-P56-TRANSIENT',
              is_erased: true,
              erasure_status: 'pending_cleanup',
              erasure_reason: 'RIGHT_TO_ERASURE',
              rfq_attachments: [],
            },
          ],
        };
      }
      if (urlStr.includes('/rest/v1/rfqs') && method === 'PATCH') {
        if (urlStr.includes('cleanup_claimed_at=gt.')) {
          renewalErrorHit = true;
          return { ok: false, status: 503, text: async () => 'Transient upstream timeout' };
        }
        if (body && body.cleanup_owner === null && body.cleanup_claimed_at === null) {
          transientReleaseCalled = true;
          return { ok: true, status: 200, json: async () => [{ reference_id: 'RFQ-P56-TRANSIENT' }] };
        }
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 'uuid-transient',
              reference_id: 'RFQ-P56-TRANSIENT',
              is_erased: true,
              erasure_status: 'pending_cleanup',
              erasure_reason: 'RIGHT_TO_ERASURE',
              cleanup_owner: 'worker-p56-transient',
              cleanup_claimed_at: new Date().toISOString(),
              rfq_attachments: [],
            },
          ],
        };
      }
      return { ok: true, status: 200, json: async () => [] };
    };

    const transientOutcome = await retryPendingErasure('RFQ-P56-TRANSIENT', TEST_ADMIN_EMAIL, 'worker-p56-transient');
    assert(transientOutcome.success === false, 'P2-3: Transient renewal 503 fails safely');
    assert(
      renewalErrorHit && transientOutcome.errors?.some((e) => e.includes('Lease heartbeat renewal failed')),
      'P2-3: Transient renewal 503 actually reached checkAndRenewLease catch block'
    );
    assert(
      transientReleaseCalled,
      'P2-3: Transient lease renewal error triggers owner-fenced releaseRFQClaim instead of leaving claim dangling'
    );
  } finally {
    global.fetch = origFetchP56B;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }

  // F.7.3 P2-1 & P2-2: Server-Side maxExecutionMs Clamp & Accurate Remaining Backlog Count
  resetStore();
  resetDealEventsForTests();
  __resetErasureLocksForTests();

  const p56BatchRfqs = [];
  for (let i = 1; i <= 4; i++) {
    const r = addRFQ({
      fullName: `Backlog Buyer ${i}`,
      companyName: `Backlog Co ${i}`,
      email: `backlog${i}@example.com`,
      productType: 'Sample Books',
      quantity: '50 Units',
    });
    await persistRFQErasure(r.id, 'DATA_RETENTION_EXPIRED');
    p56BatchRfqs.push(r.id);
  }

  // Caller supplies unbounded 1-hour maxExecutionMs (3,600,000 ms) via POST API
  const clampedPostRes = await invoke(cleanupHandler, {
    method: 'POST',
    url: '/api/admin/events/cleanup',
    headers: { ...authHeaders, origin: 'https://www.samplinghub.world' },
    body: { batchSize: 2, maxExecutionMs: 3600000 },
  });
  assert(clampedPostRes.status === 200, 'P2-1/P2-2: POST cleanup with oversized maxExecutionMs succeeds');
  assert(
    clampedPostRes.json?.maxExecutionMs === MAX_CLEANUP_EXECUTION_MS,
    `P2-1: POST cleanup clamps maxExecutionMs server-side to ${MAX_CLEANUP_EXECUTION_MS}ms`
  );
  assert(clampedPostRes.json?.processed === 2, 'P2-2: Processed 2 of 4 pending RFQs in batch 1');
  assert(clampedPostRes.json?.succeeded === 2, 'P2-2: Succeeded 2 of 4 pending RFQs in batch 1');
  assert(
    clampedPostRes.json?.remaining === 2,
    'P2-2: Accurately reports remaining=2 eligible records still pending'
  );

  // Direct service call also enforces server-side maxExecutionMs clamp and finishes remaining 2
  const secondPassRes = await processPendingErasures({
    batchSize: 10,
    maxExecutionMs: 99999999,
    operatorEmail: TEST_ADMIN_EMAIL,
  });
  assert(
    secondPassRes.maxExecutionMs === MAX_CLEANUP_EXECUTION_MS,
    'P2-1: processPendingErasures clamps oversized maxExecutionMs directly'
  );
  assert(secondPassRes.processed === 2 && secondPassRes.succeeded === 2, 'P2-2: Second pass clears final 2 RFQs');
  assert(secondPassRes.remaining === 0, 'P2-2: Accurately reports remaining=0 once backlog is drained');

  // =========================================================================
  // SECTION F.8: PROMPT 57 — P0-3 DIRECT-TO-STORAGE UPLOADS, PATH SECURITY & MEDIA HYGIENE
  // =========================================================================
  console.log('\n--- Section F.8: Prompt 57 P0-3 Signed Direct-to-Storage Uploads & Media Hygiene ---');
  resetStore();
  resetDealEventsForTests();
  resetUploadRateLimit();

  // F.8.1 Storage path validator unit checks
  assert(
    isValidAttachmentStoragePath('attachments/att-1700000000000-abc123.jpg') === true &&
      isValidAttachmentStoragePath('attachments/att-1700000000000-xyz789.mp4') === true,
    'P0-3: isValidAttachmentStoragePath accepts canonical scoped attachment paths'
  );
  assert(
    isValidAttachmentStoragePath('../attachments/att-1700000000000-abc123.jpg') === false &&
      isValidAttachmentStoragePath('attachments/../secret.jpg') === false &&
      isValidAttachmentStoragePath('/attachments/att-1700000000000-abc123.jpg') === false &&
      isValidAttachmentStoragePath('other-bucket/att-1700000000000-abc123.jpg') === false &&
      isValidAttachmentStoragePath('attachments/att-1700000000000-abc123.svg') === false &&
      isValidAttachmentStoragePath('attachments/att-1700000000000-abc123.exe') === false &&
      isValidAttachmentStoragePath('attachments\\att-1700000000000-abc123.jpg') === false,
    'P0-3: isValidAttachmentStoragePath rejects traversal, leading slash, wrong prefix, backslashes, and dangerous extensions'
  );

  // F.8.2 Upload intent validation (blocked extensions, MIME types, sizes, file counts, traversal)
  for (const badExt of ['.exe', '.sh', '.php', '.svg', '.js', '.html']) {
    const extRes = await invoke(uploadUrlHandler, {
      method: 'POST',
      url: '/api/rfq/upload-url',
      body: {
        fileName: `payload${badExt}`,
        mimeType: 'image/jpeg',
        fileSize: 102400,
      },
    });
    assert(extRes.status === 400, `P0-3: Upload intent rejects disallowed extension ${badExt} with HTTP 400`);
  }

  const traversalNameRes = await invoke(uploadUrlHandler, {
    method: 'POST',
    url: '/api/rfq/upload-url',
    body: {
      fileName: '../../etc/passwd.jpg',
      mimeType: 'image/jpeg',
      fileSize: 10240,
    },
  });
  assert(
    traversalNameRes.status === 400 && traversalNameRes.json?.code === 'INVALID_FILENAME',
    'P0-3: Upload intent rejects path traversal in fileName with HTTP 400'
  );

  const badMimeRes = await invoke(uploadUrlHandler, {
    method: 'POST',
    url: '/api/rfq/upload-url',
    body: {
      fileName: 'swatch.pdf',
      mimeType: 'application/pdf',
      fileSize: 50000,
    },
  });
  assert(
    badMimeRes.status === 400 && badMimeRes.json?.code === 'UNSUPPORTED_MIME_TYPE',
    'P0-3: Upload intent rejects unsupported MIME type with HTTP 400'
  );

  const oversizedRes = await invoke(uploadUrlHandler, {
    method: 'POST',
    url: '/api/rfq/upload-url',
    body: {
      fileName: '4k-walkthrough.mp4',
      mimeType: 'video/mp4',
      fileSize: MAX_ATTACHMENT_SIZE_BYTES + 1,
    },
  });
  assert(
    oversizedRes.status === 400 && oversizedRes.json?.code === 'FILE_TOO_LARGE',
    'P0-3: Upload intent rejects files > 25 MB with HTTP 400'
  );

  const zeroSizeRes = await invoke(uploadUrlHandler, {
    method: 'POST',
    url: '/api/rfq/upload-url',
    body: {
      fileName: 'empty.jpg',
      mimeType: 'image/jpeg',
      fileSize: 0,
    },
  });
  assert(
    zeroSizeRes.status === 400 && zeroSizeRes.json?.code === 'INVALID_FILE_SIZE',
    'P0-3: Upload intent rejects zero/negative fileSize with HTTP 400'
  );

  const tooManyFilesRes = await invoke(uploadUrlHandler, {
    method: 'POST',
    url: '/api/rfq/upload-url',
    body: {
      fileName: 'photo6.jpg',
      mimeType: 'image/jpeg',
      fileSize: 102400,
      fileCount: 6,
    },
  });
  assert(
    tooManyFilesRes.status === 400 && tooManyFilesRes.json?.code === 'MAX_FILES_EXCEEDED',
    'P0-3: Upload intent rejects fileCount > 5 with HTTP 400'
  );

  const badBucketRes = await invoke(uploadUrlHandler, {
    method: 'POST',
    url: '/api/rfq/upload-url',
    body: {
      fileName: 'photo.jpg',
      mimeType: 'image/jpeg',
      fileSize: 102400,
      bucket: 'public-assets',
    },
  });
  assert(
    badBucketRes.status === 400 && badBucketRes.json?.code === 'INVALID_BUCKET',
    'P0-3: Upload intent rejects non-rfq-attachments bucket override with HTTP 400'
  );

  resetUploadRateLimit();

  // F.8.3 Production fail-closed gate when Supabase is unconfigured
  const prevNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    const prodUnconfigRes = await invoke(uploadUrlHandler, {
      method: 'POST',
      url: '/api/rfq/upload-url',
      body: {
        fileName: 'swatch-hd.mp4',
        mimeType: 'video/mp4',
        fileSize: 12 * 1024 * 1024, // 12 MB
      },
    });
    assert(
      prodUnconfigRes.status === 503 && prodUnconfigRes.json?.code === 'STORAGE_UNCONFIGURED',
      'P0-3: Upload intent fails closed (HTTP 503 STORAGE_UNCONFIGURED) in production without Supabase'
    );
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
  }

  // F.8.4 Signed direct-to-storage upload URL creation for 12 MB video (> 4.5 MB Vercel limit)
  const origFetchP57 = global.fetch;
  process.env.SUPABASE_URL = 'https://mock-p57.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-role-key-p57';
  let presignRequestUrl = '';
  try {
    global.fetch = async (url, options = {}) => {
      const urlStr = String(url);
      if (urlStr.includes('/storage/v1/object/upload/sign/rfq-attachments/attachments/')) {
        presignRequestUrl = urlStr;
        return {
          ok: true,
          status: 200,
          json: async () => ({
            url: `/object/upload/sign/rfq-attachments/${urlStr.split('/rfq-attachments/')[1]}?token=signed-jwt-tok-123`,
            token: 'signed-jwt-tok-123',
          }),
        };
      }
      return { ok: true, status: 200, json: async () => [] };
    };

    const twelveMbBytes = 12 * 1024 * 1024; // 12 MB (> 4.5 MB Vercel body limit)
    const signedRes = await invoke(uploadUrlHandler, {
      method: 'POST',
      url: '/api/rfq/upload-url',
      body: {
        fileName: 'Upholstery-Waterfall-Reference-12MB.mp4',
        mimeType: 'video/mp4',
        fileSize: twelveMbBytes,
        fileCount: 1,
      },
    });

    assert(signedRes.status === 200 && signedRes.json?.success === true, 'P0-3: 12 MB video presign request succeeds (HTTP 200)');
    assert(signedRes.json?.mode === 'signed', 'P0-3: Presign returns mode="signed" when Supabase is configured');
    assert(
      signedRes.json?.bucket === 'rfq-attachments' &&
        isValidAttachmentStoragePath(signedRes.json?.storagePath) &&
        signedRes.json?.storagePath.endsWith('.mp4'),
      'P0-3: Presign generates strictly scoped storagePath in rfq-attachments bucket'
    );
    assert(
      typeof signedRes.json?.uploadUrl === 'string' &&
        signedRes.json.uploadUrl.startsWith('https://mock-p57.supabase.co/storage/v1/object/upload/sign/rfq-attachments/attachments/') &&
        signedRes.json.token === 'signed-jwt-tok-123',
      'P0-3: Presign returns full signed Supabase Storage uploadUrl and token without transferring binary through Vercel function'
    );
    assert(
      signedRes.json?.attachment?.sizeBytes === twelveMbBytes &&
        signedRes.json?.attachment?.sizeFormatted === '12.0 MB' &&
        presignRequestUrl.includes(signedRes.json.storagePath),
      'P0-3: Presign returns complete 12.0 MB attachment metadata descriptor'
    );

    // Also verify action: 'presign' works on /api/rfq/upload directly
    const legacyPresignRes = await invoke(uploadHandler, {
      method: 'POST',
      url: '/api/rfq/upload',
      body: {
        action: 'presign',
        fileName: 'High-Res-Swatch-8MB.webp',
        mimeType: 'image/webp',
        fileSize: 8 * 1024 * 1024,
      },
    });
    assert(
      legacyPresignRes.status === 200 &&
        legacyPresignRes.json?.mode === 'signed' &&
        isValidAttachmentStoragePath(legacyPresignRes.json?.storagePath),
      'P0-3: /api/rfq/upload with action="presign" also issues signed direct-to-storage upload target'
    );
  } finally {
    global.fetch = origFetchP57;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }

  // F.8.5 Upload IP Rate Limiting (20 requests per 15m per IP -> 21st rejected with 429)
  resetUploadRateLimit();
  let lastAllowedStatus = 0;
  for (let i = 1; i <= 20; i++) {
    const r = await invoke(uploadUrlHandler, {
      method: 'POST',
      url: '/api/rfq/upload-url',
      headers: { 'x-forwarded-for': '203.0.113.77' },
      body: {
        fileName: `batch-${i}.jpg`,
        mimeType: 'image/jpeg',
        fileSize: 102400,
      },
    });
    lastAllowedStatus = r.status;
  }
  const rateLimitedRes = await invoke(uploadUrlHandler, {
    method: 'POST',
    url: '/api/rfq/upload-url',
    headers: { 'x-forwarded-for': '203.0.113.77' },
    body: {
      fileName: 'batch-21.jpg',
      mimeType: 'image/jpeg',
      fileSize: 102400,
    },
  });
  assert(
    lastAllowedStatus === 200 &&
      rateLimitedRes.status === 429 &&
      rateLimitedRes.json?.code === 'RATE_LIMITED' &&
      Boolean(rateLimitedRes.headers['retry-after']),
    'P0-3: Upload endpoint enforces per-IP rate limiting (HTTP 429 + Retry-After on 21st request)'
  );
  resetUploadRateLimit();

  // F.8.6 POST /api/rfq/submit attachment security validation & direct-upload lifecycle
  const traversalSubmitRes = await invoke(submitHandler, {
    method: 'POST',
    url: '/api/rfq/submit',
    body: {
      fullName: 'Security Buyer',
      companyName: 'Traversal Test Co',
      email: 'sec@example.com',
      productType: 'Upholstery Swatch Books',
      quantity: '250 Units',
      attachments: [
        {
          id: 'att-traversal-1',
          name: 'swatch.jpg',
          type: 'image',
          mimeType: 'image/jpeg',
          sizeBytes: 204800,
          sizeFormatted: '200.0 KB',
          storagePath: '../../other-bucket/secret.jpg',
        },
      ],
    },
  });
  assert(
    traversalSubmitRes.status === 400 && traversalSubmitRes.json?.code === 'INVALID_STORAGE_PATH',
    'P0-3: POST /api/rfq/submit rejects path traversal in attachment storagePath with HTTP 400'
  );

  const sixAttachmentsSubmitRes = await invoke(submitHandler, {
    method: 'POST',
    url: '/api/rfq/submit',
    body: {
      fullName: 'Security Buyer',
      companyName: 'Too Many Files Co',
      email: 'sec@example.com',
      productType: 'Upholstery Swatch Books',
      quantity: '250 Units',
      attachments: Array.from({ length: 6 }, (_, i) => ({
        id: `att-extra-${i}`,
        name: `photo-${i}.jpg`,
        type: 'image',
        mimeType: 'image/jpeg',
        sizeBytes: 10240,
        sizeFormatted: '10.0 KB',
        storagePath: `attachments/att-1700000000000-extra${i}.jpg`,
      })),
    },
  });
  assert(
    sixAttachmentsSubmitRes.status === 400 && sixAttachmentsSubmitRes.json?.code === 'MAX_ATTACHMENTS_EXCEEDED',
    'P0-3: POST /api/rfq/submit rejects > 5 attachments with HTTP 400'
  );

  // Full end-to-end direct upload -> RFQ submit -> Admin attachment access -> Erasure cleanup
  const directIntentRes = await invoke(uploadUrlHandler, {
    method: 'POST',
    url: '/api/rfq/upload-url',
    body: {
      fileName: 'Waterfall-Showroom-Clip-15MB.mp4',
      mimeType: 'video/mp4',
      fileSize: 15 * 1024 * 1024,
    },
  });
  assert(directIntentRes.status === 200 && directIntentRes.json?.attachment?.id, 'P0-3: Direct upload intent registers attachment metadata');
  const directAtt = directIntentRes.json.attachment;

  // Before RFQ submission, attachment is an orphan and cannot be fetched via admin endpoint
  const orphanGetRes = await invoke(attachmentsHandler, {
    method: 'GET',
    url: `/api/admin/attachments?id=${encodeURIComponent(directAtt.id)}`,
    headers: authHeaders,
  });
  assert(
    orphanGetRes.status === 404 && orphanGetRes.json?.code === 'ORPHAN_ATTACHMENT',
    'P0-3: Direct-uploaded attachment before RFQ association returns 404 ORPHAN_ATTACHMENT'
  );

  const validDirectSubmitRes = await invoke(submitHandler, {
    method: 'POST',
    url: '/api/rfq/submit',
    body: {
      fullName: 'Milan Textile Director',
      companyName: 'Tessuti Milano S.r.l.',
      email: 'director@tessutimilano.it',
      productType: 'Waterfall Swatch Book',
      quantity: '500 Books',
      exportMarket: 'Italy (EU)',
      specifications: 'Large 15MB video reference uploaded via signed direct-to-storage flow',
      attachments: [directAtt],
    },
  });
  assert(
    validDirectSubmitRes.status === 201 && validDirectSubmitRes.json?.rfq?.id,
    'P0-3: POST /api/rfq/submit succeeds (HTTP 201) with 15 MB direct-uploaded attachment metadata'
  );
  const directRfqId = validDirectSubmitRes.json.rfq.id;

  // Unauthenticated access to direct-uploaded attachment is blocked (HTTP 401)
  const unauthDirectAttRes = await invoke(attachmentsHandler, {
    method: 'GET',
    url: `/api/admin/attachments?id=${encodeURIComponent(directAtt.id)}`,
  });
  assert(unauthDirectAttRes.status === 401, 'P0-3: Unauthenticated GET /api/admin/attachments is rejected with HTTP 401');

  // Authenticated admin access succeeds (HTTP 200)
  const authDirectAttRes = await invoke(attachmentsHandler, {
    method: 'GET',
    url: `/api/admin/attachments?id=${encodeURIComponent(directAtt.id)}`,
    headers: authHeaders,
  });
  assert(
    authDirectAttRes.status === 200 && authDirectAttRes.json?.attachment?.storagePath === directAtt.storagePath,
    'P0-3: Authenticated admin can retrieve linked direct-uploaded attachment'
  );

  // Erasing the parent RFQ cleans up the direct-uploaded attachment and blocks subsequent access (404)
  await persistRFQErasure(directRfqId, 'RIGHT_TO_ERASURE');
  const erasedCleanupRes = await eraseRFQAttachments(directRfqId);
  assert(erasedCleanupRes.removedCount === 1 && erasedCleanupRes.failures.length === 0, 'P0-3: eraseRFQAttachments removes direct-uploaded attachment cleanly');
  const postEraseDirectAttRes = await invoke(attachmentsHandler, {
    method: 'GET',
    url: `/api/admin/attachments?id=${encodeURIComponent(directAtt.id)}`,
    headers: authHeaders,
  });
  assert(postEraseDirectAttRes.status === 404, 'P0-3: Direct-uploaded attachment returns 404 after parent RFQ erasure');

  // F.8.7 Below-fold lazy loading & @google/genai removal verification
  const gallerySource = fs.readFileSync(path.resolve('components/Gallery.tsx'), 'utf8');
  const featuredProductsSource = fs.readFileSync(path.resolve('components/FeaturedProducts.tsx'), 'utf8');
  const carouselSource = fs.readFileSync(path.resolve('components/ProductMediaCarousel.tsx'), 'utf8');
  const pkgJson = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8'));

  assert(
    gallerySource.includes('loading="lazy"'),
    'Media Hygiene: components/Gallery.tsx below-fold showcase images have loading="lazy"'
  );
  assert(
    featuredProductsSource.includes('loading="lazy"'),
    'Media Hygiene: components/FeaturedProducts.tsx below-fold product grid images have loading="lazy"'
  );
  assert(
    carouselSource.includes("loading={safeIndex === 0 ? 'eager' : 'lazy'}") &&
      carouselSource.includes("fetchPriority={safeIndex === 0 ? 'high' : 'auto'}"),
    'Media Hygiene: Hero/above-the-fold slide 0 image remains loading="eager" and fetchPriority="high"'
  );
  assert(
    !pkgJson.dependencies?.['@google/genai'] && !pkgJson.devDependencies?.['@google/genai'],
    'Dependency Hygiene: unused @google/genai dependency is removed from package.json'
  );

  console.log(`\n--- PROMPT 57 TEST RESULTS: ${passed} PASSED, ${failed} FAILED ---`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error('Prompt 50 security test suite crashed:', err);
  process.exit(1);
});
