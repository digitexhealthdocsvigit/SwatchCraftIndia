/**
 * SamplingHub Fabric Consumption Calculator & Server-Side Access Control Test Suite (Prompt 61).
 *
 * Run with:
 *   node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_fabric_calculator.js
 */
import { EventEmitter } from 'node:events';
import {
  toMillimetres,
  fromMillimetres,
  calculateFabricConsumption,
  DEFAULT_CALCULATOR_INPUT,
} from '../utils/fabricCalculatorEngine.ts';
import {
  evaluateCalculatorAccess,
  parseLaunchDateUtc,
  CUSTOMER_SESSION_COOKIE,
} from '../api/_lib/calculatorAccess.ts';
import calculatorAccessHandler from '../api/tools/calculator-access.ts';
import customerAuthHandler from '../api/tools/auth.ts';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed += 1;
    console.log(`  [PASS] ${message}`);
  } else {
    failed += 1;
    console.error(`  [FAIL] ${message}`);
  }
}

function approxEqual(a, b, tol = 1e-3) {
  return Math.abs(a - b) <= tol;
}

async function invokeHandler(handler, { method = 'GET', url = '/', headers = {}, body = undefined }) {
  const req = new EventEmitter();
  req.method = method;
  req.url = url;
  req.headers = { host: 'www.samplinghub.world', ...headers };
  req.socket = { remoteAddress: '127.0.0.1' };
  if (body !== undefined) {
    req.body = body;
  }

  let statusCode = 200;
  const resHeaders = {};
  let rawBody = '';

  const res = {
    set statusCode(code) {
      statusCode = code;
    },
    get statusCode() {
      return statusCode;
    },
    setHeader(name, value) {
      resHeaders[name.toLowerCase()] = value;
    },
    getHeader(name) {
      return resHeaders[name.toLowerCase()];
    },
    end(chunk = '') {
      rawBody += chunk;
    },
  };

  await handler(req, res);
  let json = null;
  try {
    json = rawBody ? JSON.parse(rawBody) : null;
  } catch {
    json = null;
  }
  return { status: statusCode, headers: resHeaders, rawBody, json };
}

async function runSuite() {
  console.log('=== SAMPLINGHUB PROMPT 61: FABRIC CONSUMPTION CALCULATOR & ACCESS CONTROL TESTS ===\n');

  // -------------------------------------------------------------------------
  // 1. Unit Conversions
  // -------------------------------------------------------------------------
  console.log('1. Unit Conversions (mm, cm, in, m)...');
  assert(toMillimetres(250, 'mm') === 250, 'mm -> mm is exact (250)');
  assert(toMillimetres(145, 'cm') === 1450, 'cm -> mm is exact (145 cm = 1450 mm)');
  assert(approxEqual(toMillimetres(54, 'in'), 1371.6), 'in -> mm is exact (54 in = 1371.6 mm)');
  assert(toMillimetres(1.5, 'm') === 1500, 'm -> mm is exact (1.5 m = 1500 mm)');
  assert(approxEqual(fromMillimetres(25.4, 'in'), 1), 'mm -> in round-trips (25.4 mm = 1 in)');
  assert(approxEqual(fromMillimetres(1500, 'm'), 1.5), 'mm -> m round-trips (1500 mm = 1.5 m)');

  // -------------------------------------------------------------------------
  // 2. Phase 4 Manufacturing Regression Benchmark (Multi-Design)
  // -------------------------------------------------------------------------
  console.log('\n2. Phase 4 Manufacturing Regression Benchmark (3000mm roll, 200x300mm, 50 designs, 60 books)...');
  const benchmarkInput = {
    rollWidth: 3000,
    rollWidthUnit: 'mm',
    usableWidthOverride: null,
    leftSelvedgeMm: 0,
    rightSelvedgeMm: 0,
    additionalEdgeAllowanceMm: 0,
    rollLengthM: null,
    cuttingGapMm: 0,
    swatchWidth: 200,
    swatchHeight: 300,
    swatchUnit: 'mm',
    swatchDimensionMode: 'cutting',
    cuttingAllowanceMm: 0,
    finishingAllowanceMm: 0,
    interSwatchGapMm: 0,
    books: 60,
    designs: 50,
    swatchesPerDesignPerBook: 1,
    productionOverrunPct: 0,
    defectAllowancePct: 0,
    purchaseRoundingIncrementM: 0,
    fabricPricePerMetre: null,
    cuttingMode: 'compare',
  };

  const bench = calculateFabricConsumption(benchmarkInput);
  assert(bench.valid === true, 'Benchmark input is valid');
  assert(bench.totalBooks === 60, 'Benchmark totalBooks === 60');
  assert(bench.totalDesigns === 50, 'Benchmark totalDesigns === 50');
  assert(bench.swatchesPerDesign === 60, 'Benchmark swatchesPerDesign === 60');
  assert(bench.totalSwatches === 3000, 'Benchmark totalSwatches === 3000');

  // Vertical: 3000 / 200 = 15 across; ceil(60 / 15) = 4 rows/design; 4 * 300mm = 1.2m/design; 50 * 1.2m = 60.0m
  assert(bench.vertical.feasible === true, 'Benchmark vertical feasible');
  assert(bench.vertical.swatchesPerRow === 15, 'Benchmark vertical swatchesPerRow === 15');
  assert(bench.vertical.rowsPerDesign === 4, 'Benchmark vertical rowsPerDesign === 4');
  assert(bench.vertical.totalRows === 200, 'Benchmark vertical totalRows === 200');
  assert(approxEqual(bench.vertical.lengthPerDesignM, 1.2), 'Benchmark vertical lengthPerDesignM === 1.2 m');
  assert(approxEqual(bench.vertical.theoreticalTotalLinearMetres, 60.0), 'Benchmark vertical total === 60.0 m');
  assert(approxEqual(bench.vertical.linearMetresPerBook, 1.0), 'Benchmark vertical linearMetresPerBook === 1.0 m');
  assert(approxEqual(bench.vertical.fabricUtilizationPct, 100), 'Benchmark vertical utilization === 100%');
  assert(approxEqual(bench.vertical.geometricWasteAreaM2, 0), 'Benchmark vertical waste === 0 m²');

  // Horizontal: 3000 / 300 = 10 across; ceil(60 / 10) = 6 rows/design; 6 * 200mm = 1.2m/design; 50 * 1.2m = 60.0m
  assert(bench.horizontal.feasible === true, 'Benchmark horizontal feasible');
  assert(bench.horizontal.swatchesPerRow === 10, 'Benchmark horizontal swatchesPerRow === 10');
  assert(bench.horizontal.rowsPerDesign === 6, 'Benchmark horizontal rowsPerDesign === 6');
  assert(bench.horizontal.totalRows === 300, 'Benchmark horizontal totalRows === 300');
  assert(approxEqual(bench.horizontal.theoreticalTotalLinearMetres, 60.0), 'Benchmark horizontal total === 60.0 m');

  // Dynamic orientation difference: 50 books (not divisible by 15, divisible by 10)
  // Vertical: ceil(50/15)=4 rows * 300mm = 1.2m/design * 50 = 60.0m
  // Horizontal: ceil(50/10)=5 rows * 200mm = 1.0m/design * 50 = 50.0m (saves 10m!)
  const dynamicBooks = calculateFabricConsumption({
    ...benchmarkInput,
    books: 50,
    cuttingMode: 'auto',
  });
  assert(approxEqual(dynamicBooks.vertical.theoreticalTotalLinearMetres, 60.0), '50 books vertical = 60.0 m');
  assert(approxEqual(dynamicBooks.horizontal.theoreticalTotalLinearMetres, 50.0), '50 books horizontal = 50.0 m');
  assert(dynamicBooks.recommendedOrientation === 'horizontal', 'Auto selects lower-consumption horizontal (50m < 60m)');
  assert(dynamicBooks.selectedOrientation === 'horizontal', 'Selected orientation matches auto recommendation');

  // Dynamic allowance recalculation: 50mm selvedge each side -> usable 2900mm -> vertical drops 15 -> 14 across
  const withSelvedge = calculateFabricConsumption({
    ...benchmarkInput,
    leftSelvedgeMm: 50,
    rightSelvedgeMm: 50,
  });
  assert(withSelvedge.normalized.usableWidthMm === 2900, 'Selvedges reduce usable width to 2900 mm');
  assert(withSelvedge.vertical.swatchesPerRow === 14, 'Vertical across drops from 15 to 14');
  assert(withSelvedge.vertical.rowsPerDesign === 5, 'Vertical rows/design increases from 4 to 5 (ceil(60/14))');
  assert(withSelvedge.vertical.remainingWidthMm === 100, 'Vertical remaining width is 100 mm');
  assert(withSelvedge.vertical.geometricWasteAreaM2 > 0, 'Selvedge & trailing slots generate non-zero waste area');

  // -------------------------------------------------------------------------
  // 3. Finished vs Cutting Dimensions, Kerf, Overrun, Defect, Rounding, Cost
  // -------------------------------------------------------------------------
  console.log('\n3. Finished vs Cutting Sizes, Allowances, Rounding & Cost Estimates...');
  const finishedMode = calculateFabricConsumption({
    ...DEFAULT_CALCULATOR_INPUT,
    rollWidth: 145,
    rollWidthUnit: 'cm',
    leftSelvedgeMm: 25,
    rightSelvedgeMm: 25,
    additionalEdgeAllowanceMm: 10,
    cuttingGapMm: 2,
    interSwatchGapMm: 3,
    swatchWidth: 18,
    swatchHeight: 24,
    swatchUnit: 'cm',
    swatchDimensionMode: 'finished',
    cuttingAllowanceMm: 6,
    finishingAllowanceMm: 4,
    books: 100,
    designs: 10,
    swatchesPerDesignPerBook: 1,
    productionOverrunPct: 10,
    defectAllowancePct: 5,
    purchaseRoundingIncrementM: 1,
    fabricPricePerMetre: 12.5,
    cuttingMode: 'vertical',
  });
  assert(finishedMode.valid === true, 'Finished mode with cm units is valid');
  assert(finishedMode.normalized.rollWidthMm === 1450, '145 cm roll normalized to 1450 mm');
  assert(finishedMode.normalized.usableWidthMm === 1390, 'Usable width = 1450 - 25 - 25 - 10 = 1390 mm');
  assert(finishedMode.normalized.finishedWidthMm === 180, 'Finished width = 180 mm');
  assert(finishedMode.normalized.finishedHeightMm === 240, 'Finished height = 240 mm');
  assert(finishedMode.normalized.cuttingWidthMm === 190, 'Cutting width = 180 + 6 + 4 = 190 mm');
  assert(finishedMode.normalized.cuttingHeightMm === 250, 'Cutting height = 240 + 6 + 4 = 250 mm');
  assert(finishedMode.normalized.effectiveGapMm === 5, 'Effective gap = 2 + 3 = 5 mm');
  // floor((1390 + 5) / (190 + 5)) = floor(1395 / 195) = 7 across
  assert(finishedMode.vertical.swatchesPerRow === 7, 'Swatches across with 5mm gap = 7');
  assert(finishedMode.vertical.overrunSwatchesPerDesign === 10, '10% overrun on 100 swatches/design = 10');
  assert(finishedMode.vertical.practicalTotalLinearMetres > finishedMode.vertical.theoreticalTotalLinearMetres, 'Practical > theoretical when overrun and defect > 0');
  assert(
    finishedMode.vertical.recommendedPurchaseMetres >= finishedMode.vertical.practicalTotalLinearMetres &&
      finishedMode.vertical.recommendedPurchaseMetres % 1 === 0,
    'Recommended purchase rounds UP to 1m increment'
  );
  assert(
    finishedMode.vertical.estimatedTotalFabricCost !== null &&
      approxEqual(
        finishedMode.vertical.estimatedTotalFabricCost,
        finishedMode.vertical.recommendedPurchaseMetres * 12.5
      ),
    'Optional fabric cost equals recommendedPurchaseMetres * pricePerMetre'
  );
  assert(
    finishedMode.vertical.estimatedCostPerBook !== null &&
      approxEqual(
        finishedMode.vertical.estimatedCostPerBook,
        finishedMode.vertical.estimatedTotalFabricCost / 100
      ),
    'Cost per book equals total cost / books'
  );

  // Usable width override
  const overrideRes = calculateFabricConsumption({
    ...benchmarkInput,
    rollWidth: 1500,
    usableWidthOverride: 1200,
  });
  assert(overrideRes.normalized.usableWidthMm === 1200, 'Usable width override respected (1200 mm)');
  assert(overrideRes.vertical.swatchesPerRow === 6, '1200 / 200 = 6 across');

  // -------------------------------------------------------------------------
  // 4. Edge Cases: Exact Fit, Oversized, Zero, Negative, NaN, Large Orders
  // -------------------------------------------------------------------------
  console.log('\n4. Edge Cases (Exact Fit, Oversized, Zero, Negative, NaN, Large Orders)...');
  const exactFit = calculateFabricConsumption({
    ...benchmarkInput,
    rollWidth: 200,
    swatchWidth: 200,
    swatchHeight: 300,
    cuttingMode: 'auto',
  });
  assert(exactFit.valid === true, 'Exact-fit width (200mm on 200mm roll) is valid');
  assert(exactFit.vertical.feasible === true && exactFit.vertical.swatchesPerRow === 1, 'Vertical fits exactly 1 across');
  assert(exactFit.horizontal.feasible === false, 'Horizontal (300mm on 200mm roll) is infeasible');
  assert(exactFit.recommendedOrientation === 'vertical', 'Auto selects only feasible orientation (vertical)');

  const oversized = calculateFabricConsumption({
    ...benchmarkInput,
    rollWidth: 150,
    swatchWidth: 200,
    swatchHeight: 300,
    cuttingMode: 'auto',
  });
  assert(oversized.valid === false, 'Oversized swatch in both orientations is invalid');
  assert(oversized.vertical.feasible === false && oversized.horizontal.feasible === false, 'Both orientations marked infeasible');

  const zeroQty = calculateFabricConsumption({ ...benchmarkInput, books: 0 });
  assert(zeroQty.valid === false && zeroQty.errors.length > 0, 'Zero books rejected with validation error');

  const negDim = calculateFabricConsumption({ ...benchmarkInput, rollWidth: -100, leftSelvedgeMm: -5 });
  assert(negDim.valid === false && negDim.errors.length >= 2, 'Negative dimensions rejected');
  assert(!Number.isNaN(negDim.vertical.theoreticalTotalLinearMetres), 'Never produces NaN on invalid input');

  const nanInput = calculateFabricConsumption({ ...benchmarkInput, swatchWidth: NaN, books: Infinity });
  assert(nanInput.valid === false, 'NaN/Infinity inputs rejected cleanly');
  assert(Number.isFinite(nanInput.vertical.recommendedPurchaseMetres), 'Output remains finite on NaN/Infinity input');

  const excessiveAllowance = calculateFabricConsumption({
    ...benchmarkInput,
    rollWidth: 500,
    leftSelvedgeMm: 300,
    rightSelvedgeMm: 250,
  });
  assert(excessiveAllowance.valid === false, 'Allowances exceeding roll width rejected');

  const largeOrder = calculateFabricConsumption({
    ...benchmarkInput,
    books: 10000,
    designs: 100,
    swatchesPerDesignPerBook: 2,
  });
  assert(largeOrder.valid === true, 'Large order (10,000 books × 100 designs × 2) calculates cleanly');
  assert(largeOrder.totalSwatches === 2_000_000, 'Large order totalSwatches === 2,000,000');
  assert(Number.isFinite(largeOrder.vertical.recommendedPurchaseMetres), 'Large order consumption is finite');
  assert(largeOrder.vertical.visual.previewRowsCount === 6, 'SVG preview caps rows at 6 for browser responsiveness');

  // -------------------------------------------------------------------------
  // 5. SVG Layout Data Consistency With Calculation Engine
  // -------------------------------------------------------------------------
  console.log('\n5. SVG Layout Data Consistency...');
  const svgTest = calculateFabricConsumption({
    ...benchmarkInput,
    rollWidth: 1450,
    leftSelvedgeMm: 25,
    rightSelvedgeMm: 25,
    cuttingGapMm: 2,
    swatchWidth: 200,
    swatchHeight: 300,
    books: 16,
    designs: 5,
    cuttingMode: 'vertical',
  });
  const vis = svgTest.vertical.visual;
  // usable = 1400mm; floor((1400+2)/(200+2)) = floor(1402/202) = 6 across; ceil(16/6) = 3 rows; last row has 4 real + 2 empty slots
  assert(vis.swatchesPerRow === 6, 'SVG swatchesPerRow matches engine (6)');
  assert(vis.rowsPerDesign === 3, 'SVG rowsPerDesign matches engine (3)');
  assert(vis.swatches.length === 18, 'SVG emits 6 × 3 = 18 swatch slots');
  assert(vis.swatches.filter((s) => !s.isEmptySlot).length === 16, 'SVG marks exactly 16 filled swatches');
  assert(vis.swatches.filter((s) => s.isEmptySlot).length === 2, 'SVG marks exactly 2 trailing spare slots');
  assert(
    approxEqual(vis.remainingStartXMm, vis.usableStartXMm + vis.occupiedWidthMm),
    'SVG remainingStartXMm === usableStartXMm + occupiedWidthMm'
  );
  assert(
    vis.swatches.every(
      (s) =>
        s.xMm >= vis.usableStartXMm - 1e-6 &&
        s.xMm + s.widthMm <= vis.usableStartXMm + vis.occupiedWidthMm + 1e-6
    ),
    'Every SVG swatch rectangle lies strictly inside the occupied usable width'
  );

  // -------------------------------------------------------------------------
  // 6. Access Policy & 30-Day Launch Window Tests
  // -------------------------------------------------------------------------
  console.log('\n6. Centralized Launch Date & 30-Day Access Policy...');
  assert(parseLaunchDateUtc('2026-12-01').valid === true, 'Valid ISO date 2026-12-01 parses');
  assert(parseLaunchDateUtc('2026-02-31').valid === false, 'Calendar rollover 2026-02-31 rejected');
  assert(parseLaunchDateUtc('').valid === false, 'Empty launch date treated as unset');

  const noDate = evaluateCalculatorAccess({ launchDateEnv: '', now: new Date('2027-06-01T00:00:00Z') });
  assert(noDate.accessAllowed === true && noDate.mode === 'open_unconfigured', 'No launch date -> OPEN');

  const beforeLaunch = evaluateCalculatorAccess({
    launchDateEnv: '2026-12-01',
    now: new Date('2026-11-28T12:00:00Z'),
  });
  assert(beforeLaunch.accessAllowed === true && beforeLaunch.mode === 'open_pre_launch', 'Before launch -> OPEN');

  const day1 = evaluateCalculatorAccess({
    launchDateEnv: '2026-12-01',
    now: new Date('2026-12-01T00:00:00Z'),
  });
  assert(day1.accessAllowed === true && day1.mode === 'open_free_window' && day1.daysRemaining === 30, 'Day 1 -> OPEN (30 days remaining)');

  const day30End = evaluateCalculatorAccess({
    launchDateEnv: '2026-12-01',
    now: new Date('2026-12-30T23:59:59Z'),
  });
  assert(day30End.accessAllowed === true && day30End.mode === 'open_free_window' && day30End.daysRemaining === 1, 'Day 30 boundary (23:59:59Z) -> OPEN (1 day remaining)');

  const day31Unauth = evaluateCalculatorAccess({
    launchDateEnv: '2026-12-01',
    now: new Date('2026-12-31T00:00:00Z'),
    authenticatedUser: null,
  });
  assert(
    day31Unauth.accessAllowed === false &&
      day31Unauth.mode === 'auth_required' &&
      day31Unauth.requiresAuth === true,
    'After Day 30 unauthenticated -> BLOCKED (auth_required)'
  );

  const day31Auth = evaluateCalculatorAccess({
    launchDateEnv: '2026-12-01',
    now: new Date('2026-12-31T00:00:00Z'),
    authenticatedUser: { id: 'usr-1', email: 'buyer@mill.com', fullName: 'Test Buyer' },
  });
  assert(
    day31Auth.accessAllowed === true &&
      day31Auth.mode === 'auth_required' &&
      day31Auth.authenticated === true,
    'After Day 30 authenticated -> ALLOWED'
  );

  // -------------------------------------------------------------------------
  // 7. Server-Side HTTP Handler Enforcement Tests
  // -------------------------------------------------------------------------
  console.log('\n7. Server-Side API Endpoint Enforcement (/api/tools/calculator-access & /api/tools/auth)...');
  const origLaunch = process.env.CALCULATOR_LAUNCH_DATE;
  const origSupaUrl = process.env.SUPABASE_URL;
  const origSupaKey = process.env.SUPABASE_ANON_KEY;
  const origFetch = global.fetch;

  try {
    // A. Unconfigured launch date -> open
    delete process.env.CALCULATOR_LAUNCH_DATE;
    const openRes = await invokeHandler(calculatorAccessHandler, {
      method: 'GET',
      url: '/api/tools/calculator-access',
    });
    assert(openRes.status === 200 && openRes.json?.accessAllowed === true, 'GET access returns 200 OPEN when launch date unset');
    assert(openRes.headers['cache-control'] === 'no-store', 'GET access sets Cache-Control: no-store');

    // B. Past 30-day window -> POST blocked with 401 when unauthenticated
    process.env.CALCULATOR_LAUNCH_DATE = '2025-01-01';
    process.env.SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_ANON_KEY = 'mock-anon-key-12345678901234567890';

    const unauthPost = await invokeHandler(calculatorAccessHandler, {
      method: 'POST',
      url: '/api/tools/calculator-access',
    });
    assert(unauthPost.status === 401 && unauthPost.json?.error === 'AUTHENTICATION_REQUIRED', 'POST access returns 401 when past 30 days & unauthenticated');

    // C. Invalid token rejected with 401
    global.fetch = async () => ({ ok: false, status: 401, json: async () => ({ message: 'Invalid JWT' }) });
    const badTokenPost = await invokeHandler(calculatorAccessHandler, {
      method: 'POST',
      url: '/api/tools/calculator-access',
      headers: { cookie: `${CUSTOMER_SESSION_COOKIE}=invalid_token_value_1234567890` },
    });
    assert(badTokenPost.status === 401 && badTokenPost.json?.authenticated === false, 'POST access rejects invalid Supabase token with 401');

    // D. Valid Supabase token verified server-side -> 200 allowed
    global.fetch = async (url) => {
      if (String(url).includes('/auth/v1/user')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            id: 'supa-user-42',
            email: 'planner@textilemill.com',
            user_metadata: { full_name: 'Asha Patel', company: 'Surat Looms', country: 'India' },
          }),
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    };
    const validTokenPost = await invokeHandler(calculatorAccessHandler, {
      method: 'POST',
      url: '/api/tools/calculator-access',
      headers: { cookie: `${CUSTOMER_SESSION_COOKIE}=valid_supabase_jwt_token_1234567890` },
    });
    assert(
      validTokenPost.status === 200 &&
        validTokenPost.json?.accessAllowed === true &&
        validTokenPost.json?.user?.email === 'planner@textilemill.com',
      'POST access allows verified Supabase customer token with 200'
    );

    // E. /api/tools/auth CSRF origin rejection, validation, login, logout
    const badOrigin = await invokeHandler(customerAuthHandler, {
      method: 'POST',
      url: '/api/tools/auth',
      headers: { origin: 'https://evil.example.com' },
      body: { action: 'login', email: 'a@b.com', password: 'password123' },
    });
    assert(badOrigin.status === 403, 'POST /api/tools/auth rejects untrusted cross-origin with 403');

    const badRegister = await invokeHandler(customerAuthHandler, {
      method: 'POST',
      url: '/api/tools/auth',
      body: { action: 'register', email: 'not-an-email', password: 'short' },
    });
    assert(badRegister.status === 400, 'POST /api/tools/auth validates registration input (400)');

    global.fetch = async (url) => {
      if (String(url).includes('/auth/v1/token')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            access_token: 'mock_valid_jwt_access_token_1234567890',
            user: {
              id: 'supa-user-42',
              email: 'planner@textilemill.com',
              user_metadata: { full_name: 'Asha Patel', company: 'Surat Looms', country: 'India' },
            },
          }),
        };
      }
      return { ok: false, status: 400, json: async () => ({}) };
    };
    const loginRes = await invokeHandler(customerAuthHandler, {
      method: 'POST',
      url: '/api/tools/auth',
      body: { action: 'login', email: 'planner@textilemill.com', password: 'strongpassword123' },
    });
    assert(loginRes.status === 200 && loginRes.json?.authenticated === true, 'Login succeeds via Supabase GoTrue');
    assert(
      String(loginRes.headers['set-cookie'] || '').includes('HttpOnly') &&
        String(loginRes.headers['set-cookie'] || '').includes('SameSite=Strict'),
      'Login sets HttpOnly SameSite=Strict customer cookie'
    );
    assert(!loginRes.rawBody.includes('mock_valid_jwt_access_token'), 'Access token is never leaked in JSON body');

    const logoutRes = await invokeHandler(customerAuthHandler, {
      method: 'POST',
      url: '/api/tools/auth',
      body: { action: 'logout' },
    });
    assert(
      logoutRes.status === 200 && String(logoutRes.headers['set-cookie'] || '').includes('Max-Age=0'),
      'Logout clears customer session cookie'
    );
  } finally {
    global.fetch = origFetch;
    if (origLaunch === undefined) delete process.env.CALCULATOR_LAUNCH_DATE;
    else process.env.CALCULATOR_LAUNCH_DATE = origLaunch;
    if (origSupaUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = origSupaUrl;
    if (origSupaKey === undefined) delete process.env.SUPABASE_ANON_KEY;
    else process.env.SUPABASE_ANON_KEY = origSupaKey;
  }

  console.log(`\n=== FABRIC CALCULATOR SUITE RESULTS: ${passed} PASSED, ${failed} FAILED ===`);
  if (failed > 0) process.exit(1);
}

runSuite().catch((err) => {
  console.error('Fabric calculator test suite crashed:', err);
  process.exit(1);
});
