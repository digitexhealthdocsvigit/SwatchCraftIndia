/**
 * Focused regression tests for Deals remediation Stage 1 (issues B and C).
 *
 * B: latest qualification per deal must survive a global event log well past 100 rows.
 * C: the feed cursor must not skip events sharing a timestamp, and must dedupe by ID.
 *
 * Run: node scripts/test_deals_remediation.js
 */
import { TEST_ADMIN_EMAIL } from './_test_env.js';
import { EventEmitter } from 'node:events';
import { addRFQ, resetStore } from '../api/_lib/store.ts';
import {
  appendDealEvent,
  listDealEvents,
  listLatestQualifications,
  resetDealEventsForTests,
} from '../api/_lib/events.ts';
import { generateSessionToken } from '../api/_lib/auth.ts';
import rfqsHandler from '../api/admin/rfqs.ts';
import { buildFeedQuery, isAbortError, mergeFeedEvents } from '../components/dealsFeedCursor.ts';

process.env.NODE_ENV = 'test';
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
delete process.env.VERCEL;
delete process.env.VERCEL_ENV;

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
  constructor({ method = 'GET', url = '/', headers = {}, body = null } = {}) {
    super();
    this.method = method;
    this.url = url;
    this.headers = headers;
    this.socket = { remoteAddress: '127.0.0.1' };
    this._payload = body;
  }
  send() {
    process.nextTick(() => {
      if (this._payload) {
        this.emit(
          'data',
          typeof this._payload === 'string' ? this._payload : JSON.stringify(this._payload)
        );
      }
      this.emit('end');
    });
  }
}

async function invoke(handler, { method = 'GET', url = '/', headers = {}, body = null }) {
  const req = new MockRequest({ method, url, headers, body });
  const res = new MockResponse();
  const finished = new Promise((resolve) => res.on('finish', resolve));
  req.send();
  await handler(req, res);
  await finished;
  let json = null;
  try {
    json = JSON.parse(res.body);
  } catch {}
  return { status: res.statusCode, headers: res.headers, json };
}

function event(id, createdAt, extra = {}) {
  return {
    id,
    rfqReference: 'RFQ-2026-9001',
    type: 'deal.status_changed',
    actor: 'admin:test@example.com',
    summary: `event ${id}`,
    createdAt,
    ...extra,
  };
}

async function testFeedCursor() {
  console.log('\n--- C: feed cursor and dedupe ---');

  const tied = '2026-11-11T10:00:00.000Z';
  const first = mergeFeedEvents([], [event('e1', tied), event('e2', tied)], []);
  assert(first.events.length === 2, 'Identical-timestamp events are both retained');
  assert(first.cursor === tied, 'Cursor advances to the shared newest timestamp');

  const duplicate = mergeFeedEvents(first.events, [event('e1', tied), event('e2', tied)], first.seenIds);
  assert(duplicate.events.length === 2, 'Re-delivered page creates no duplicate rows');
  assert(duplicate.cursor === undefined, 'Cursor does not move on duplicate-only pages');

  const older = event('e0', '2026-11-11T09:59:00.000Z');
  const newer = event('e3', '2026-11-11T10:05:00.000Z');
  const outOfOrder = mergeFeedEvents(first.events, [older, newer], first.seenIds);
  assert(
    outOfOrder.cursor === newer.createdAt,
    'Cursor advances from the newest accepted event, not incoming[0]'
  );
  assert(outOfOrder.events[0].id === 'e3', 'Feed stays in descending createdAt order');

  const many = Array.from({ length: 45 }, (_, i) =>
    event(`m${i}`, new Date(Date.UTC(2026, 10, 11, 12, 0, i)).toISOString())
  );
  const bounded = mergeFeedEvents([], many, []);
  assert(bounded.events.length === 40, 'Retained feed is bounded to 40 rows');

  let seen = [];
  let previous = [];
  for (let i = 0; i < 250; i += 1) {
    const page = [event(`s${i}`, new Date(Date.UTC(2026, 10, 11, 13, 0, i)).toISOString())];
    const merged = mergeFeedEvents(previous, page, seen);
    previous = merged.events;
    seen = merged.seenIds;
  }
  assert(seen.length <= 200, 'Dedupe state is bounded to 200 IDs');
  assert(seen.includes('s249'), 'Bounded dedupe state keeps the newest IDs');

  const initialQuery = new URLSearchParams(buildFeedQuery(true, undefined));
  assert(initialQuery.get('limit') === '20', 'Initial feed query keeps the 20-row limit');
  assert(!initialQuery.has('since'), 'Initial feed query omits the cursor');

  const pollQuery = new URLSearchParams(buildFeedQuery(false, tied));
  assert(pollQuery.get('since') === tied, 'Incremental feed query sends the inclusive cursor');

  assert(isAbortError({ name: 'AbortError' }), 'AbortError is recognised for silent cancellation');
  assert(!isAbortError(new Error('network')), 'Network errors are not treated as cancellation');

  const controller = new AbortController();
  const pending = (async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
    if (controller.signal.aborted) {
      const err = new Error('aborted');
      err.name = 'AbortError';
      throw err;
    }
  })();
  controller.abort();
  let ignored = false;
  try {
    await pending;
  } catch (err) {
    ignored = isAbortError(err);
  }
  assert(ignored, 'Cancelled request is ignored instead of surfacing as a feed error');
}

async function testEventLogFilters() {
  console.log('\n--- B: event log filtering and inclusive cursor ---');

  resetDealEventsForTests();

  const created = await appendDealEvent({
    rfqReference: 'RFQ-2026-9100',
    type: 'deal.created',
    actor: 'system:intake',
    summary: 'New inquiry',
  });
  await appendDealEvent({
    rfqReference: 'RFQ-2026-9100',
    type: 'deal.qualified',
    actor: 'agent:rules-v1',
    summary: 'Qualified',
    metadata: { tier: 'B', score: 55 },
  });

  const sameTimestamp = await listDealEvents({ since: created.createdAt });
  assert(
    sameTimestamp.some((item) => item.id === created.id),
    'Inclusive cursor returns an event at the exact cursor timestamp'
  );

  const onlyQualified = await listDealEvents({ type: 'deal.qualified' });
  assert(
    onlyQualified.length === 1 && onlyQualified[0].type === 'deal.qualified',
    'Type filter returns only the requested event type'
  );
}

async function testQualificationBeyondWindow() {
  console.log('\n--- B: qualification older than the global 100-event window ---');

  resetStore();
  resetDealEventsForTests();

  const rfq = addRFQ({
    fullName: 'Priya Raman',
    companyName: 'Raman Interiors',
    email: 'priya@ramaninteriors.example',
    phone: '+91 98765 43210',
    productType: 'Upholstery Swatch Books',
    quantity: '600 Units',
    exportMarket: 'Singapore',
    specifications:
      'Hardbound swatch books with 120 references, navy buckram, silver foil and waterfall interiors for a premium residential collection.',
    source: 'Website RFQ Form',
    attachments: [],
  });

  const qualifiedAt = new Date().toISOString();
  await appendDealEvent({
    rfqReference: rfq.id,
    type: 'deal.qualified',
    actor: 'agent:rules-v1',
    summary: 'Qualified as Tier A',
    metadata: { score: 88, tier: 'A', reasons: ['strong brief'], qualifiedAt },
  });

  for (let i = 0; i < 130; i += 1) {
    await appendDealEvent({
      rfqReference: 'RFQ-2026-9999',
      type: 'deal.status_changed',
      actor: 'admin:test@example.com',
      summary: `noise ${i}`,
      metadata: { from: 'New', to: 'Under Review' },
    });
  }

  const latest = await listLatestQualifications([rfq.id]);
  assert(latest.get(rfq.id)?.metadata?.tier === 'A', 'Qualification survives 130 newer events');
  assert(latest.size === 1, 'Unrelated references are not returned');

  const token = generateSessionToken(TEST_ADMIN_EMAIL);
  const list = await invoke(rfqsHandler, {
    url: '/api/admin/rfqs',
    headers: { cookie: `samplinghub_admin_token=${token}` },
  });
  const listed = (list.json?.rfqs || []).find((item) => item.id === rfq.id);
  assert(list.status === 200, 'Deal list still returns 200 with a busy event log');
  assert(
    listed?.qualification?.tier === 'A',
    'Deal list exposes a qualification older than the newest 100 events'
  );
}

async function testSupabaseChunking() {
  console.log('\n--- B: chunked Supabase qualification queries ---');

  process.env.SUPABASE_URL = 'https://staging.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';
  const originalFetch = globalThis.fetch;
  const calls = [];

  const rowFor = (reference, index) => ({
    id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
    rfq_reference: reference,
    type: 'deal.qualified',
    actor: 'agent:rules-v1',
    summary: 'qualified',
    metadata: { tier: 'B', score: 50 },
    created_at: new Date(Date.UTC(2026, 10, 11, 10, 0, index)).toISOString(),
  });

  try {
    const references = Array.from({ length: 60 }, (_, i) => `RFQ-2026-${8000 + i}`);
    globalThis.fetch = async (url) => {
      calls.push(String(url));
      const parsed = new URL(String(url));
      const refs = Array.from(parsed.searchParams.get('rfq_reference').matchAll(/"([^"]+)"/g)).map(
        (match) => match[1]
      );
      const rows = refs.map((ref, index) => rowFor(ref, index));
      return { ok: true, json: async () => rows, text: async () => '' };
    };

    const result = await listLatestQualifications(references);
    assert(result.size === 60, 'All 60 references receive a qualification');
    assert(calls.length === 3, 'Sixty references are fetched in three chunk queries (25 per chunk)');
    assert(
      calls.every((url) => url.includes('type=eq.deal.qualified')),
      'Qualification queries filter to deal.qualified'
    );
    assert(
      calls.every((url) => url.includes('order=created_at.desc%2Cid.desc')),
      'Qualification queries order by created_at then id'
    );

    calls.length = 0;
    const pageRefs = Array.from({ length: 25 }, (_, i) => `RFQ-2026-${7000 + i}`);
    globalThis.fetch = async (url) => {
      calls.push(String(url));
      const parsed = new URL(String(url));
      const offset = Number(parsed.searchParams.get('offset') || '0');
      if (offset === 0) {
        const rows = [];
        for (let i = 0; i < 20; i += 1) {
          for (let copy = 0; copy < 5; copy += 1) {
            rows.push(rowFor(pageRefs[i], i * 5 + copy));
          }
        }
        return { ok: true, json: async () => rows, text: async () => '' };
      }
      return {
        ok: true,
        json: async () => pageRefs.slice(20).map((ref, index) => rowFor(ref, 100 + index)),
        text: async () => '',
      };
    };

    const paged = await listLatestQualifications(pageRefs);
    assert(paged.size === 25, 'Pagination resolves references beyond the first page');
    assert(calls.length === 2, 'A full first page triggers exactly one additional page query');
    assert(
      calls.some((url) => url.includes('offset=100')),
      'Second page is requested with offset=100'
    );
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
}

async function run() {
  console.log('--- DEALS REMEDIATION STAGE 1 TESTS (B + C) ---');
  try {
    await testFeedCursor();
    await testEventLogFilters();
    await testQualificationBeyondWindow();
    await testSupabaseChunking();
  } finally {
    resetDealEventsForTests();
    resetStore();
  }

  console.log(`\n--- REMEDIATION RESULTS: ${passed} PASSED, ${failed} FAILED ---`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error('Deals remediation test crashed:', err);
  process.exit(1);
});
