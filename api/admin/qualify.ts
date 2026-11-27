import type { IncomingMessage, ServerResponse } from 'node:http';
import { applyCors, getSessionFromRequest, isTrustedOrigin } from '../_lib/auth.js';
import { retrieveAllRFQs } from '../_lib/store.js';
import { qualifyDeal } from '../_lib/dealAgent.js';
import { appendDealEvent, isValidRfqReference } from '../_lib/events.js';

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

export default async function handler(req: RequestWithBody, res: ServerResponse) {
  applyCors(req, res, 'POST, OPTIONS', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  if (!isTrustedOrigin(req)) {
    res.statusCode = 403;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Forbidden: untrusted origin' }));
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
  const id = payload?.id;
  if (!isValidRfqReference(id)) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'Invalid or missing rfq ID',
        code: 'VALIDATION_INVALID_RFQ_REFERENCE',
      })
    );
    return;
  }

  let rfq;
  try {
    const rfqs = await retrieveAllRFQs();
    rfq = rfqs.find((record) => record.id === id);
  } catch (err: any) {
    console.error('[POST /api/admin/qualify] RFQ lookup failed:', err?.message || err);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        success: false,
        error: 'Deal storage is unavailable.',
        code: 'STORAGE_UNAVAILABLE',
      })
    );
    return;
  }

  if (!rfq) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'RFQ not found' }));
    return;
  }

  // Prevent re-populating personal data on erased records
  if (rfq.isErased) {
    res.statusCode = 409;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        success: false,
        error: 'Cannot qualify an erased RFQ record.',
        code: 'RFQ_ERASED',
      })
    );
    return;
  }

  const qualification = qualifyDeal({
    fullName: rfq.fullName,
    companyName: rfq.companyName,
    email: rfq.email,
    phone: rfq.phone,
    productType: rfq.productType,
    quantity: rfq.quantity,
    exportMarket: rfq.exportMarket,
    specifications: rfq.specifications,
    attachments: rfq.attachments,
  });

  const actor = `admin:${authResult.email || 'unknown'}`;

  try {
    const event = await appendDealEvent({
      rfqReference: rfq.id,
      type: 'deal.qualified',
      actor,
      summary: `${rfq.companyName || rfq.fullName} qualified as Tier ${qualification.tier} (${qualification.score}/100)`,
      metadata: { ...qualification },
    });

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ success: true, qualification, event }));
  } catch (err: any) {
    console.error('[POST /api/admin/qualify] Event log write failed:', err?.message || err);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        success: false,
        error: 'Qualification could not be recorded in the deal activity log.',
        code: 'EVENT_LOG_UNAVAILABLE',
      })
    );
  }
}
