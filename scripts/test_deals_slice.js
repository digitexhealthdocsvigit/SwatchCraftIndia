/**
 * Deals vertical slice tests.
 *
 * Covers the qualification agent rubric and the append-only deal event log
 * (local adapter). These modules read env at call time, so clearing Supabase
 * variables keeps the test on the local store without touching production.
 */
import { qualifyDeal } from '../api/_lib/dealAgent.ts';
import {
  appendDealEvent,
  listDealEvents,
  resetDealEventsForTests,
} from '../api/_lib/events.ts';

let passed = 0;
let failed = 0;

function assert(condition, label) {
  if (condition) {
    passed += 1;
    console.log(`[PASS] ${label}`);
  } else {
    failed += 1;
    console.error(`[FAIL] ${label}`);
  }
}

async function main() {
  console.log('--- STARTING DEALS VERTICAL SLICE TESTS ---\n');

  // 1. Agent rubric
  console.log('Agent: qualification rubric');
  const strongLead = qualifyDeal({
    fullName: 'Dana Hartley',
    companyName: 'Hartley Construction',
    email: 'dana@hartleyconstruction.co.uk',
    phone: '+44 20 7946 0100',
    productType: 'Upholstery Swatch Books',
    quantity: '500 Units',
    exportMarket: 'United Kingdom',
    specifications:
      'Hardbound 3mm Kappa board with navy buckram, matte silver foil branding, four-tier waterfall interior and pinked fabric edges for 120 upholstery references.',
    attachments: [
      { type: 'image', name: 'reference.jpg' },
      { type: 'video', name: 'walkthrough.mp4' },
    ],
  });
  assert(strongLead.tier === 'A', `High-intent lead is Tier A (got ${strongLead.tier}, ${strongLead.score})`);
  assert(strongLead.score >= 70, `High-intent lead scores >= 70 (got ${strongLead.score})`);
  assert(strongLead.reasons.length >= 5, 'Qualification exposes itemised reasons');
  assert(
    typeof strongLead.recommendedAction === 'string' && strongLead.recommendedAction.length > 10,
    'Qualification returns a recommended action'
  );
  assert(strongLead.model === 'rules-v1', 'Qualification records the model version');

  const weakLead = qualifyDeal({
    fullName: 'Sam',
    companyName: 'Sam',
    email: 'sam@gmail.com',
    productType: 'Wallpaper Catalog',
    quantity: 'unknown',
    exportMarket: 'International Export',
  });
  assert(weakLead.tier === 'C', `Low-intent lead is Tier C (got ${weakLead.tier}, ${weakLead.score})`);
  assert(weakLead.score < 45, `Low-intent lead scores < 45 (got ${weakLead.score})`);

  const repeatA = qualifyDeal({ quantity: '300 Units', exportMarket: 'Germany', specifications: 'x'.repeat(130), email: 'buyer@firma.de' });
  const repeatB = qualifyDeal({ quantity: '300 Units', exportMarket: 'Germany', specifications: 'x'.repeat(130), email: 'buyer@firma.de' });
  assert(
    repeatA.score === repeatB.score && repeatA.tier === repeatB.tier,
    'Agent is deterministic for identical input'
  );

  const bounded = qualifyDeal({
    fullName: 'A',
    companyName: 'B',
    email: 'c@corp.example',
    phone: '+91 9000000000',
    productType: 'Waterfall Swatch Cards Upholstery Ring Swatch Sample Cards',
    quantity: '999999 Units',
    exportMarket: 'United States',
    specifications: 'y'.repeat(5000),
    attachments: [
      { type: 'video', name: 'a.mp4' },
      { type: 'video', name: 'b.mp4' },
    ],
  });
  assert(bounded.score >= 0 && bounded.score <= 100, `Score is clamped to 0..100 (got ${bounded.score})`);

  const imageOnly = qualifyDeal({ attachments: [{ type: 'image', name: 'a.jpg' }] });
  const withVideo = qualifyDeal({
    attachments: [
      { type: 'image', name: 'a.jpg' },
      { type: 'video', name: 'b.mp4' },
    ],
  });
  assert(
    withVideo.score >= imageOnly.score,
    `Video reference does not reduce score (${withVideo.score} >= ${imageOnly.score})`
  );

  // 2. Event log
  console.log('\nEvent log: append and read');
  resetDealEventsForTests();

  const created = await appendDealEvent({
    rfqReference: 'RFQ-TEST-0001',
    type: 'deal.created',
    actor: 'system:intake',
    summary: 'New inquiry from Test Fabrics',
    metadata: { quantity: '500 Units' },
  });
  assert(Boolean(created.id) && created.rfqReference === 'RFQ-TEST-0001', 'Appends a deal.created event');
  assert(created.type === 'deal.created' && created.actor === 'system:intake', 'Persists type and actor');
  assert(Number.isFinite(Date.parse(created.createdAt)), 'Event carries a valid timestamp');

  await new Promise((resolve) => setTimeout(resolve, 5));
  const qualified = await appendDealEvent({
    rfqReference: 'RFQ-TEST-0001',
    type: 'deal.qualified',
    actor: 'agent:rules-v1',
    summary: 'Test Fabrics qualified as Tier A (88/100)',
    metadata: { score: 88, tier: 'A', recommendedAction: strongLead.recommendedAction },
  });
  await new Promise((resolve) => setTimeout(resolve, 5));
  await appendDealEvent({
    rfqReference: 'RFQ-TEST-0002',
    type: 'deal.status_changed',
    actor: 'admin:owner@example.com',
    summary: 'Other deal moved to Under Review',
  });

  const all = await listDealEvents({ limit: 20 });
  assert(all.length === 3, `Lists all appended events (got ${all.length})`);
  assert(all[0].rfqReference === 'RFQ-TEST-0002', 'Newest event is returned first');

  const scoped = await listDealEvents({ rfqReference: 'RFQ-TEST-0001' });
  assert(scoped.length === 2, `Filters by RFQ reference (got ${scoped.length})`);
  assert(scoped.every((event) => event.rfqReference === 'RFQ-TEST-0001'), 'Scoped list contains only that RFQ');

  const sinceResult = await listDealEvents({ since: qualified.createdAt });
  assert(
    sinceResult.length === 2,
    `Inclusive since filter returns the cursor event and later events (got ${sinceResult.length})`
  );
  assert(sinceResult[0].type === 'deal.status_changed', 'Inclusive since filter still orders newest first');

  const clamped = await listDealEvents({ limit: 500 });
  assert(clamped.length <= 100, `Limit is clamped to 100 (got ${clamped.length})`);

  const requalified = await listDealEvents({ rfqReference: 'RFQ-TEST-0001', limit: 1 });
  assert(
    requalified[0].metadata?.score === 88 && requalified[0].metadata?.tier === 'A',
    'Qualification metadata round-trips through the log'
  );

  // 3. Validation
  console.log('\nEvent log: validation');
  let rejected = false;
  try {
    await appendDealEvent({ rfqReference: 'RFQ-TEST-0003', type: 'deal.bogus', actor: 'x', summary: 'bad' });
  } catch {
    rejected = true;
  }
  assert(rejected, 'Rejects an unknown event type');

  let emptySummaryRejected = false;
  try {
    await appendDealEvent({ rfqReference: 'RFQ-TEST-0003', type: 'deal.created', actor: 'x', summary: '   ' });
  } catch {
    emptySummaryRejected = true;
  }
  assert(emptySummaryRejected, 'Rejects an empty summary');

  resetDealEventsForTests();
  const afterReset = await listDealEvents({ limit: 10 });
  assert(afterReset.length === 0, 'Reset clears the local event log');

  console.log(`\n--- RESULTS: ${passed} PASSED, ${failed} FAILED ---`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Deals slice test crashed:', err);
  process.exit(1);
});
