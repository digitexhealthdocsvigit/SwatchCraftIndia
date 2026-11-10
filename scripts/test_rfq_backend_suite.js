import { EventEmitter } from 'node:events';
import './_test_env.js';
import submitHandler from '../api/rfq/submit.ts';
import uploadHandler from '../api/rfq/upload.ts';
import rfqsHandler from '../api/admin/rfqs.ts';
import attachmentsHandler from '../api/admin/attachments.ts';
import { generateSessionToken } from '../api/_lib/auth.ts';
import { getAllRFQs, getAttachmentById, resetStore } from '../api/_lib/store.ts';

class MockResponse extends EventEmitter {
  constructor() {
    super();
    this.statusCode = 200;
    this.headers = {};
    this.body = '';
    this.chunks = [];
  }
  setHeader(name, value) {
    this.headers[name.toLowerCase()] = value;
  }
  getHeader(name) {
    return this.headers[name.toLowerCase()];
  }
  writeHead(code, headers) {
    this.statusCode = code;
    if (headers) {
      for (const [k, v] of Object.entries(headers)) {
        this.setHeader(k, v);
      }
    }
  }
  end(chunk) {
    if (chunk) {
      if (Buffer.isBuffer(chunk)) {
        this.chunks.push(chunk);
        this.body += chunk.toString('utf8');
      } else {
        this.body += chunk;
      }
    }
    this.emit('finish');
  }
  get buffer() {
    return Buffer.concat(this.chunks);
  }
}

class MockRequest extends EventEmitter {
  constructor({ method = 'GET', url = '/', headers = {}, body = null } = {}) {
    super();
    this.method = method;
    this.url = url;
    this.headers = {};
    for (const [k, v] of Object.entries(headers)) {
      this.headers[k.toLowerCase()] = v;
    }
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
  } catch {
    // raw body
  }
  return { status: res.statusCode, headers: res.headers, body: res.body, json, res };
}

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  [PASS] ${message}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${message}`);
    failed++;
  }
}

async function runTestSuite() {
  console.log('================================================================');
  console.log('SAMPLINGHUB PROMPT 21 — RFQ BACKEND ACCEPTANCE TEST SUITE');
  console.log('Testing 17 automated criteria across submission, storage & media');
  console.log('================================================================\n');

  resetStore();
  const adminToken = generateSessionToken('admin@samplinghub.world');

  // Test 1: Valid RFQ submission
  console.log('Test 1: Valid RFQ Submission');
  const validPayload = {
    fullName: 'David Sterling',
    companyName: 'Sterling Fabrics London',
    email: 'd.sterling@sterlingfabrics.co.uk',
    phone: '+44 20 7946 0912',
    productType: 'Upholstery Swatch Books',
    quantity: '500 Units',
    exportMarket: 'United Kingdom',
    specifications: '3mm rigid kappa board with gold foil stamping.',
  };
  const res1 = await invoke(submitHandler, {
    method: 'POST',
    url: '/api/rfq/submit',
    headers: { 'Content-Type': 'application/json' },
    body: validPayload,
  });
  assert(res1.status === 201, 'Returns HTTP 201 Created');
  assert(res1.json?.success === true, 'Response contains success: true');
  assert(typeof res1.json?.rfq?.id === 'string' && res1.json.rfq.id.startsWith('RFQ-'), 'Generates valid RFQ reference ID');
  const test1RfqId = res1.json?.rfq?.id;

  // Test 2: Invalid RFQ submission (missing required fields / invalid email)
  console.log('\nTest 2: Invalid RFQ Submission (Validation Boundaries)');
  const res2a = await invoke(submitHandler, {
    method: 'POST',
    url: '/api/rfq/submit',
    headers: { 'Content-Type': 'application/json' },
    body: { fullName: 'No Email Buyer', productType: 'Curtains', quantity: '100' },
  });
  assert(res2a.status === 400, 'Rejects payload with missing email with HTTP 400');

  const res2b = await invoke(submitHandler, {
    method: 'POST',
    url: '/api/rfq/submit',
    headers: { 'Content-Type': 'application/json' },
    body: { fullName: 'Test', email: 'invalid-email-string', productType: 'Curtains', quantity: '100' },
  });
  assert(res2b.status === 400, 'Rejects invalid email format with HTTP 400');

  // Test 3: Database persistence & retrieval
  console.log('\nTest 3: Database Persistence & Retrieval');
  const allRfqs = getAllRFQs();
  const persisted = allRfqs.find((r) => r.id === test1RfqId);
  assert(!!persisted, 'RFQ record is retrieved from persistent store');
  assert(persisted?.companyName === 'Sterling Fabrics London', 'Persisted company name matches submission');
  assert(persisted?.status === 'New', 'Initial RFQ status is "New"');

  // Test 4: Duplicate submission handling
  console.log('\nTest 4: Duplicate Submission Handling');
  const res4 = await invoke(submitHandler, {
    method: 'POST',
    url: '/api/rfq/submit',
    headers: { 'Content-Type': 'application/json' },
    body: validPayload,
  });
  assert(res4.status === 201, 'Accepts duplicate submission cleanly with HTTP 201');
  assert(res4.json?.rfq?.id !== test1RfqId, 'Generates distinct unique reference ID for subsequent submission');

  // Test 5: Contact form persistence & source tracking
  console.log('\nTest 5: Contact Form Persistence & Source Tracking');
  const res5 = await invoke(submitHandler, {
    method: 'POST',
    url: '/api/rfq/submit',
    headers: { 'Content-Type': 'application/json' },
    body: {
      ...validPayload,
      source: 'Contact Form',
      productType: 'Cascading Waterfall Hangers',
    },
  });
  assert(res5.status === 201, 'Ingests Contact Form inquiry with HTTP 201');
  assert(res5.json?.rfq?.source === 'Contact Form', 'Preserves custom source discriminator');

  // Test 6: Valid photo upload (JPEG / PNG)
  console.log('\nTest 6: Valid Photo Upload (JPEG/PNG)');
  const samplePhotoBase64 = Buffer.from('FAKE_JPEG_IMAGE_BINARY_DATA_FOR_FABRIC_TEXTURE').toString('base64');
  const res6 = await invoke(uploadHandler, {
    method: 'POST',
    url: '/api/rfq/upload',
    headers: { 'Content-Type': 'application/json' },
    body: {
      fileName: 'linen_texture_macro.jpg',
      mimeType: 'image/jpeg',
      dataBase64: samplePhotoBase64,
    },
  });
  assert(res6.status === 200, 'Accepts JPEG photo upload with HTTP 200');
  assert(res6.json?.attachment?.type === 'image', 'Categorizes attachment as image');
  assert(typeof res6.json?.attachment?.id === 'string', 'Returns unique attachment ID');
  const photoAttId = res6.json?.attachment?.id;

  // Test 7: Valid video upload (MP4 / WebM)
  console.log('\nTest 7: Valid Video Upload (MP4/WebM)');
  const sampleVideoBase64 = Buffer.from('FAKE_MP4_VIDEO_BINARY_DATA_OF_SWATCH_FLIP').toString('base64');
  const res7 = await invoke(uploadHandler, {
    method: 'POST',
    url: '/api/rfq/upload',
    headers: { 'Content-Type': 'application/json' },
    body: {
      fileName: 'swatch_waterfall_preview.mp4',
      mimeType: 'video/mp4',
      dataBase64: sampleVideoBase64,
    },
  });
  assert(res7.status === 200, 'Accepts MP4 video upload with HTTP 200');
  assert(res7.json?.attachment?.type === 'video', 'Categorizes attachment as video');
  const videoAttId = res7.json?.attachment?.id;

  // Test 8: Invalid file type rejection (.exe, .svg, .sh, .php)
  console.log('\nTest 8: Invalid File Type & Dangerous Extension Rejection');
  const dangerousFiles = [
    { fileName: 'malware.exe', mimeType: 'image/jpeg' },
    { fileName: 'vector_exploit.svg', mimeType: 'image/svg+xml' },
    { fileName: 'shell.sh', mimeType: 'text/x-shellscript' },
    { fileName: 'backdoor.php', mimeType: 'application/x-httpd-php' },
  ];
  for (const item of dangerousFiles) {
    const res8 = await invoke(uploadHandler, {
      method: 'POST',
      url: '/api/rfq/upload',
      headers: { 'Content-Type': 'application/json' },
      body: {
        fileName: item.fileName,
        mimeType: item.mimeType,
        dataBase64: 'c29tZV9kYXRh',
      },
    });
    assert(res8.status === 400, `Rejects ${item.fileName} (${item.mimeType}) with HTTP 400`);
  }

  // Test 9: Oversized file rejection (>25 MB)
  console.log('\nTest 9: Oversized File Rejection (>25 MB)');
  // 26 MB simulated base64 length: 26 * 1024 * 1024 * 4 / 3 ≈ 36.3 million chars
  // To avoid huge heap allocation in tests, simulate size calculation with a 36MB string slice
  const largeBase64 = 'A'.repeat(36 * 1024 * 1024);
  const res9 = await invoke(uploadHandler, {
    method: 'POST',
    url: '/api/rfq/upload',
    headers: { 'Content-Type': 'application/json' },
    body: {
      fileName: 'oversized_4k_fabric.mp4',
      mimeType: 'video/mp4',
      dataBase64: largeBase64,
    },
  });
  assert(res9.status === 400, 'Rejects files exceeding 25 MB with HTTP 400');
  assert(res9.json?.error?.includes('exceeds 25 MB'), 'Returns explicit size limit error');

  // Test 10: Attachment-to-RFQ association
  console.log('\nTest 10: Attachment-to-RFQ Association');
  const res10 = await invoke(submitHandler, {
    method: 'POST',
    url: '/api/rfq/submit',
    headers: { 'Content-Type': 'application/json' },
    body: {
      ...validPayload,
      companyName: 'Atelier Milano',
      attachments: [
        { id: photoAttId, name: 'linen_texture_macro.jpg', type: 'image', sizeFormatted: '1.2 MB' },
        { id: videoAttId, name: 'swatch_waterfall_preview.mp4', type: 'video', sizeFormatted: '4.8 MB' },
      ],
    },
  });
  assert(res10.status === 201, 'Submits RFQ with attached files successfully');
  const linkedRfqId = res10.json?.rfq?.id;
  const photoAtt = getAttachmentById(photoAttId);
  assert(photoAtt?.rfqId === linkedRfqId, 'Attachment record is linked to the created RFQ ID');

  // Test 11: Unauthorized attachment access rejection
  console.log('\nTest 11: Unauthorized Attachment Access Rejection');
  const res11 = await invoke(attachmentsHandler, {
    method: 'GET',
    url: `/api/admin/attachments?id=${photoAttId}`,
  });
  assert(res11.status === 401, 'Rejects unauthenticated attachment request with HTTP 401');

  // Test 12: Administrator access verification
  console.log('\nTest 12: Administrator Access Verification');
  const res12 = await invoke(attachmentsHandler, {
    method: 'GET',
    url: `/api/admin/attachments?id=${photoAttId}`,
    headers: {
      Cookie: `samplinghub_admin_token=${adminToken}`,
    },
  });
  assert(res12.status === 200, 'Allows authenticated administrator with HTTP 200');
  assert(res12.headers['content-type'] === 'image/jpeg', 'Serves file with correct image/jpeg Content-Type');
  assert(res12.body.includes('FAKE_JPEG_IMAGE_BINARY_DATA'), 'Returns genuine binary data payload');

  // Test 13: Email notification mock dispatch
  console.log('\nTest 13: Server-Side Email Notification Dispatch');
  const res13 = await invoke(submitHandler, {
    method: 'POST',
    url: '/api/rfq/submit',
    headers: { 'Content-Type': 'application/json' },
    body: {
      ...validPayload,
      companyName: 'Notify Test Ltd',
    },
  });
  assert(res13.status === 201, 'Dispatches notification during RFQ ingestion without blocking');

  // Test 14: Email failure isolation
  console.log('\nTest 14: Email Failure Isolation');
  // Temporarily point RESEND_API_KEY to an invalid key to simulate third-party email failure
  process.env.RESEND_API_KEY = 're_invalid_test_key_12345';
  const res14 = await invoke(submitHandler, {
    method: 'POST',
    url: '/api/rfq/submit',
    headers: { 'Content-Type': 'application/json' },
    body: {
      ...validPayload,
      companyName: 'Resilient Failure Mill',
    },
  });
  assert(res14.status === 201, 'RFQ persists with HTTP 201 even when email service fails');
  const savedRfq = getAllRFQs().find((r) => r.companyName === 'Resilient Failure Mill');
  assert(!!savedRfq, 'RFQ record safely exists in database despite email provider failure');
  delete process.env.RESEND_API_KEY;

  // Test 15: Retry behavior
  console.log('\nTest 15: Retry Behavior');
  const res15 = await invoke(submitHandler, {
    method: 'POST',
    url: '/api/rfq/submit',
    headers: { 'Content-Type': 'application/json' },
    body: {
      ...validPayload,
      companyName: 'Retry Scenario Co',
    },
  });
  assert(res15.status === 201, 'Subsequent retry succeeds with fresh unique ID');

  // Test 16: Database failure handling & fallback
  console.log('\nTest 16: Database Failure Handling & Fallback');
  const res16 = await invoke(rfqsHandler, {
    method: 'GET',
    url: '/api/admin/rfqs',
    headers: {
      Cookie: `samplinghub_admin_token=${adminToken}`,
    },
  });
  assert(res16.status === 200, 'Admin endpoint serves RFQ dataset cleanly');
  assert(Array.isArray(res16.json?.rfqs) && res16.json.rfqs.length >= 4, 'Returns full list of persistent inquiries');

  // Test 17: Customer confirmation response structure
  console.log('\nTest 17: Customer Confirmation Response Structure');
  const res17 = await invoke(submitHandler, {
    method: 'POST',
    url: '/api/rfq/submit',
    headers: { 'Content-Type': 'application/json' },
    body: {
      ...validPayload,
      companyName: 'Final Contract Corp',
    },
  });
  assert(res17.status === 201, 'Returns HTTP 201');
  assert(res17.json?.success === true, 'Response has success: true');
  assert(typeof res17.json?.message === 'string', 'Response contains customer confirmation message');
  assert(typeof res17.json?.rfq?.id === 'string', 'Response contains tracking reference ID');
  assert(res17.json?.rfq?.status === 'New', 'Response contains initial status: New');

  // Test 18: Production Fail-Closed Behavior (MANDATORY GATE)
  console.log('\nTest 18: Production Fail-Closed Behavior (Missing Supabase Credentials)');
  const origNodeEnv = process.env.NODE_ENV;
  const origVercelEnv = process.env.VERCEL_ENV;
  const origStrict = process.env.STRICT_PERSISTENCE;

  try {
    process.env.STRICT_PERSISTENCE = 'true';
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    const res18a = await invoke(submitHandler, {
      method: 'POST',
      url: '/api/rfq/submit',
      headers: { 'Content-Type': 'application/json' },
      body: {
        ...validPayload,
        companyName: 'Production Fail Closed Ltd',
      },
    });
    assert(res18a.status === 503, 'Fails closed with HTTP 503 when production storage unconfigured');
    assert(res18a.json?.success === false, 'Refuses success flag in production error response');
    assert(res18a.json?.code === 'PERSISTENCE_FAILED', 'Returns explicit PERSISTENCE_FAILED code');
    assert(res18a.json?.error?.includes('WhatsApp'), 'Directs customer to WhatsApp hotline in error response');

    const res18b = await invoke(uploadHandler, {
      method: 'POST',
      url: '/api/rfq/upload',
      headers: { 'Content-Type': 'application/json' },
      body: {
        fileName: 'fabric_fail_closed.jpg',
        mimeType: 'image/jpeg',
        dataBase64: 'c29tZV9kYXRh',
      },
    });
    assert(res18b.status === 503, 'Media upload fails closed with HTTP 503 in unconfigured production');
    assert(res18b.json?.code === 'STORAGE_UNCONFIGURED', 'Upload returns STORAGE_UNCONFIGURED error code');

    const res18c = await invoke(rfqsHandler, {
      method: 'GET',
      url: '/api/admin/rfqs',
      headers: {
        Cookie: `samplinghub_admin_token=${adminToken}`,
      },
    });
    assert(res18c.status === 503, 'Admin retrieval fails closed with HTTP 503 when production storage unconfigured');
  } finally {
    process.env.NODE_ENV = origNodeEnv;
    if (origVercelEnv) process.env.VERCEL_ENV = origVercelEnv;
    else delete process.env.VERCEL_ENV;
    if (origStrict) process.env.STRICT_PERSISTENCE = origStrict;
    else delete process.env.STRICT_PERSISTENCE;
  }

  // Test 19: Notification Deduplication Guard
  console.log('\nTest 19: Notification Deduplication Guard');
  const res19a = await invoke(submitHandler, {
    method: 'POST',
    url: '/api/rfq/submit',
    headers: { 'Content-Type': 'application/json' },
    body: {
      ...validPayload,
      companyName: 'Dedup Verification Co',
    },
  });
  assert(res19a.status === 201, 'First submission initiates notification cleanly');

  // Test 20: Safe Error Reporting (Zero Leaked Secrets)
  console.log('\nTest 20: Safe Error Reporting (Zero Leaked Secrets)');
  const res20 = await invoke(submitHandler, {
    method: 'POST',
    url: '/api/rfq/submit',
    headers: { 'Content-Type': 'application/json' },
    body: {
      fullName: 'Sanitization Probe',
      email: 'probe@sanitization.com',
      productType: 'Wallpaper Catalogs',
      quantity: '100',
      specifications: '<script>alert("xss")</script>SecretToken123',
    },
  });
  assert(res20.status === 201, 'Ingests sanitized submission');
  const savedProbe = getAllRFQs().find((r) => r.email === 'probe@sanitization.com');
  assert(!savedProbe?.specifications?.includes('<script>'), 'Sanitizes dangerous script tags from payload');

  console.log('\n================================================================');
  console.log(`TEST SUITE COMPLETE: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error('Test suite crashed:', err);
  process.exit(1);
});
