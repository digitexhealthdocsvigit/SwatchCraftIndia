/**
 * Deals slice handler integration tests.
 *
 * Run with the test resolver:
 *   node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_handlers.js
 */
import { EventEmitter } from 'node:events';
import { TEST_ADMIN_EMAIL } from './_test_env.js';
import eventsHandler from '../api/admin/events.ts';
import qualifyHandler from '../api/admin/qualify.ts';
import rfqsHandler from '../api/admin/rfqs.ts';
import { generateSessionToken } from '../api/_lib/auth.ts';
import { addRFQ, resetStore, getAllRFQs } from '../api/_lib/store.ts';
import { resetDealEventsForTests } from '../api/_lib/events.ts';

// Keep this suite on the local adapters; never touch a configured Supabase project.
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
delete process.env.VERCEL;
delete process.env.VERCEL_ENV;
process.env.NODE_ENV = 'test';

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
        this.emit('data', typeof this._payload === 'string' ? this._payload : JSON.stringify(this._payload));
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
  return { status: res.statusCode, headers: res.headers, body: res.body, json };
}

async function run() {
  console.log('--- DEALS SLICE HANDLER TESTS ---\n');
  let passed = 0;
  let failed = 0;
  const assert = (condition, name, details = '') => {
    if (condition) {
      console.log(`[PASS] ${name}`);
      passed += 1;
    } else {
      console.error(`[FAIL] ${name}${details ? ` - ${details}` : ''}`);
      failed += 1;
    }
  };

  resetStore();
  resetDealEventsForTests();

  const token = generateSessionToken(TEST_ADMIN_EMAIL);
  const authHeaders = { cookie: `samplinghub_admin_token=${token}` };

  const rfq = addRFQ({
    fullName: 'Dana Hartley',
    companyName: 'Hartley Construction',
    email: 'dana@hartleyconstruction.co.uk',
    phone: '+44 20 7946 0100',
    productType: 'Upholstery Swatch Books',
    quantity: '500 Units',
    exportMarket: 'United Kingdom',
    specifications:
      'Hardbound 3mm Kappa board with navy buckram, matte silver foil branding and four-tier waterfall interiors for a 120-reference collection.',
    source: 'Website RFQ Form',
    attachments: [],
  });

  // 1. Unauthenticated access
  const eventsUnauth = await invoke(eventsHandler, { url: '/api/admin/events' });
  assert(eventsUnauth.status === 401, 'GET /api/admin/events without a session returns 401');

  const qualifyUnauth = await invoke(qualifyHandler, {
    method: 'POST',
    url: '/api/admin/qualify',
    headers: { 'content-type': 'application/json' },
    body: { id: rfq.id },
  });
  assert(qualifyUnauth.status === 401, 'POST /api/admin/qualify without a session returns 401');

  // 2. Origin rejection
  const qualifyCrossOrigin = await invoke(qualifyHandler, {
    method: 'POST',
    url: '/api/admin/qualify',
    headers: { ...authHeaders, origin: 'https://evil.example', 'content-type': 'application/json' },
    body: { id: rfq.id },
  });
  assert(qualifyCrossOrigin.status === 403, 'Cross-origin qualification is rejected with 403');

  // 3. Validation
  const qualifyMissingId = await invoke(qualifyHandler, {
    method: 'POST',
    url: '/api/admin/qualify',
    headers: { ...authHeaders, 'content-type': 'application/json' },
    body: {},
  });
  assert(qualifyMissingId.status === 400, 'Qualification without an id returns 400');

  // 4. Agent run
  const qualified = await invoke(qualifyHandler, {
    method: 'POST',
    url: '/api/admin/qualify',
    headers: { ...authHeaders, 'content-type': 'application/json' },
    body: { id: rfq.id },
  });
  assert(qualified.status === 200, 'Qualification succeeds with a valid session');
  assert(qualified.json?.qualification?.tier === 'A', 'Strong deal is qualified as Tier A');
  assert(
    typeof qualified.json?.qualification?.score === 'number' &&
      qualified.json.qualification.score >= 70,
    'Qualification returns an auditable score'
  );
  assert(
    Array.isArray(qualified.json?.qualification?.reasons) &&
      qualified.json.qualification.reasons.length > 0,
    'Qualification returns itemised reasons'
  );
  assert(
    qualified.json?.event?.type === 'deal.qualified' &&
      qualified.json?.event?.rfqReference === rfq.id,
    'Qualification is recorded as a deal.qualified event'
  );

  // 5. Feed
  const feed = await invoke(eventsHandler, {
    url: '/api/admin/events?limit=50',
    headers: authHeaders,
  });
  assert(feed.status === 200, 'Authenticated GET /api/admin/events returns 200');
  assert(feed.headers['cache-control'] === 'no-store', 'Feed response is marked no-store');
  assert(
    Array.isArray(feed.json?.events) &&
      feed.json.events.some((event) => event.rfqReference === rfq.id),
    'Feed contains the qualification event for the deal'
  );

  const invalidSince = await invoke(eventsHandler, {
    url: '/api/admin/events?since=not-a-date',
    headers: authHeaders,
  });
  assert(invalidSince.status === 400, 'Invalid since timestamp returns 400');

  // 6. List mapping
  const list = await invoke(rfqsHandler, { url: '/api/admin/rfqs', headers: authHeaders });
  assert(list.status === 200, 'Authenticated deal list returns 200');
  assert(list.headers['cache-control'] === 'no-store', 'Deal list is marked no-store');
  const listedDeal = (list.json?.rfqs || []).find((item) => item.id === rfq.id);
  assert(Boolean(listedDeal), 'Deal list contains the new RFQ');
  assert(listedDeal?.qualification?.tier === 'A', 'Deal list exposes the latest agent qualification');

  // 7. PATCH emits events and persists
  const patched = await invoke(rfqsHandler, {
    method: 'PATCH',
    url: '/api/admin/rfqs',
    headers: { ...authHeaders, 'content-type': 'application/json' },
    body: { id: rfq.id, status: 'Under Review' },
  });
  assert(patched.status === 200, 'PATCH status returns 200');
  assert(patched.json?.rfq?.status === 'Under Review', 'PATCH returns the persisted status');
  assert(patched.json?.eventsLogged >= 1, 'PATCH records a status event');

  const afterPatch = await invoke(rfqsHandler, { url: '/api/admin/rfqs', headers: authHeaders });
  assert(
    (afterPatch.json?.rfqs || []).find((item) => item.id === rfq.id)?.status === 'Under Review',
    'Status change is readable from storage after PATCH'
  );

  const notePatch = await invoke(rfqsHandler, {
    method: 'PATCH',
    url: '/api/admin/rfqs',
    headers: { ...authHeaders, 'content-type': 'application/json' },
    body: { id: rfq.id, internalNote: 'Buyer requested a physical sample before approval.' },
  });
  assert(notePatch.status === 200 && notePatch.json?.eventsLogged >= 1, 'Adding a note records an event');

  const patchFeed = await invoke(eventsHandler, {
    url: `/api/admin/events?rfq=${encodeURIComponent(rfq.id)}`,
    headers: authHeaders,
  });
  const eventTypes = (patchFeed.json?.events || []).map((event) => event.type);
  assert(eventTypes.includes('deal.status_changed'), 'Feed contains the status change event');
  assert(eventTypes.includes('deal.note_added'), 'Feed contains the note event');

  // 8. DELETE keeps the audit trail
  const deleted = await invoke(rfqsHandler, {
    method: 'DELETE',
    url: '/api/admin/rfqs',
    headers: { ...authHeaders, 'content-type': 'application/json' },
    body: { id: rfq.id },
  });
  assert(deleted.status === 200, 'DELETE removes the deal');
  assert(!getAllRFQs().some((item) => item.id === rfq.id), 'Deal no longer exists in storage');

  const deletionFeed = await invoke(eventsHandler, {
    url: `/api/admin/events?rfq=${encodeURIComponent(rfq.id)}`,
    headers: authHeaders,
  });
  assert(
    (deletionFeed.json?.events || []).some((event) => event.type === 'deal.deleted'),
    'Deletion event survives the deleted deal'
  );
  assert(
    (deletionFeed.json?.events || []).some((event) => event.type === 'deal.qualified'),
    'Historical qualification remains available after deletion'
  );

  console.log(`\n--- DEALS HANDLER RESULTS: ${passed} PASSED, ${failed} FAILED ---`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error('Deals handler test crashed:', err);
  process.exit(1);
});
