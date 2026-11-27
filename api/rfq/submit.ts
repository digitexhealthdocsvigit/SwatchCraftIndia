import type { IncomingMessage, ServerResponse } from 'node:http';
import { applyCors } from '../_lib/auth.js';
import {
  ALLOWED_ATTACHMENT_MIME_TYPES,
  DISALLOWED_ATTACHMENT_EXTENSIONS,
  isValidAttachmentStoragePath,
  MAX_ATTACHMENT_SIZE_BYTES,
  MAX_ATTACHMENTS_PER_RFQ,
  persistRFQ,
  RFQ_ATTACHMENTS_BUCKET,
} from '../_lib/store.js';
import { sendRfqNotification } from '../_lib/notifications.js';
import { qualifyDeal, type DealQualification } from '../_lib/dealAgent.js';
import { appendDealEvent } from '../_lib/events.js';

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

function sanitize(input: any): string {
  if (typeof input !== 'string') return '';
  return input
    .trim()
    .replace(/[<>]/g, '')
    .slice(0, 4000);
}

export default async function handler(req: RequestWithBody, res: ServerResponse) {
  applyCors(req, res, 'POST, OPTIONS');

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

  const payload = req.body || (await parseJsonBody(req));

  const fullName = sanitize(payload.fullName);
  const companyName = sanitize(payload.companyName);
  const email = sanitize(payload.email).toLowerCase();
  const phone = sanitize(payload.phone);
  const productType = sanitize(payload.productType);
  const quantity = sanitize(payload.quantity);
  const exportMarket = sanitize(payload.exportMarket);
  const specifications = sanitize(payload.specifications);
  const source = sanitize(payload.source) || 'Website RFQ Form';

  if (Array.isArray(payload.attachments) && payload.attachments.length > MAX_ATTACHMENTS_PER_RFQ) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: `Maximum ${MAX_ATTACHMENTS_PER_RFQ} attachments are permitted per RFQ submission.`,
        code: 'MAX_ATTACHMENTS_EXCEEDED',
      })
    );
    return;
  }

  const rawAttachments = Array.isArray(payload.attachments)
    ? payload.attachments.slice(0, MAX_ATTACHMENTS_PER_RFQ)
    : [];

  for (const att of rawAttachments) {
    if (!att || typeof att !== 'object') {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Invalid attachment metadata entry.' }));
      return;
    }

    if (att.bucket !== undefined && att.bucket !== RFQ_ATTACHMENTS_BUCKET) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: `Invalid attachment bucket: must be '${RFQ_ATTACHMENTS_BUCKET}'.`,
          code: 'INVALID_ATTACHMENT_BUCKET',
        })
      );
      return;
    }

    if (att.storagePath !== undefined && att.storagePath !== null && att.storagePath !== '') {
      if (!isValidAttachmentStoragePath(att.storagePath)) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            error:
              'Invalid attachment storagePath: must be a scoped path under attachments/ in rfq-attachments.',
            code: 'INVALID_STORAGE_PATH',
          })
        );
        return;
      }
    }

    if (att.sizeBytes !== undefined && att.sizeBytes !== null) {
      if (
        typeof att.sizeBytes !== 'number' ||
        !Number.isFinite(att.sizeBytes) ||
        att.sizeBytes <= 0 ||
        att.sizeBytes > MAX_ATTACHMENT_SIZE_BYTES
      ) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            error: 'Invalid attachment sizeBytes: must be positive and at most 25 MB.',
            code: 'INVALID_ATTACHMENT_SIZE',
          })
        );
        return;
      }
    }

    if (att.mimeType !== undefined && att.mimeType !== null && att.mimeType !== '') {
      const normalizedMime = String(att.mimeType).trim().toLowerCase();
      if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(normalizedMime)) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            error: `Unsupported attachment mimeType: '${normalizedMime}'.`,
            code: 'UNSUPPORTED_ATTACHMENT_MIME',
          })
        );
        return;
      }
    }

    if (typeof att.name === 'string' && att.name.trim()) {
      const lowerAttName = att.name.trim().toLowerCase();
      if (DISALLOWED_ATTACHMENT_EXTENSIONS.some((ext) => lowerAttName.endsWith(ext))) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            error: 'Attachment filename uses a disallowed extension.',
            code: 'DISALLOWED_ATTACHMENT_EXTENSION',
          })
        );
        return;
      }
    }
  }

  const attachments = rawAttachments.map((att: any) => ({
    id: att.id ? sanitize(String(att.id)) : undefined,
    name: sanitize(att.name || 'attachment').replace(/[^\w.-]/g, '_'),
    type: att.type === 'video' ? 'video' : 'image',
    mimeType: att.mimeType ? sanitize(att.mimeType).toLowerCase() : undefined,
    sizeBytes: typeof att.sizeBytes === 'number' ? att.sizeBytes : undefined,
    sizeFormatted: sanitize(att.sizeFormatted || 'Unknown size'),
    storagePath: att.storagePath ? String(att.storagePath).trim() : undefined,
  }));

  // Mandatory Validation
  if (!fullName || !email || !productType || !quantity) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'Missing mandatory fields: fullName, email, productType, and quantity are required.',
      })
    );
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Please provide a valid email address.' }));
    return;
  }

  // 1. Persist RFQ Record (Production Fail-Closed Boundary)
  try {
    const rfqRecord = await persistRFQ({
      fullName,
      companyName: companyName || fullName,
      email,
      phone,
      productType,
      quantity,
      exportMarket: exportMarket || 'International Export',
      specifications,
      source,
      attachments,
    });

    // 2. Record the deal in the append-only activity log and run the qualification agent.
    // Best-effort: the RFQ is already durably persisted, so an event-log outage must not
    // turn a successful lead capture into a failure response.
    let qualification: DealQualification | undefined;
    try {
      const company = rfqRecord.companyName || rfqRecord.fullName;
      await appendDealEvent({
        rfqReference: rfqRecord.id,
        type: 'deal.created',
        actor: 'system:intake',
        summary: `New inquiry from ${company} — ${rfqRecord.productType} (${rfqRecord.quantity})`,
        metadata: {
          productType: rfqRecord.productType,
          quantity: rfqRecord.quantity,
          exportMarket: rfqRecord.exportMarket,
          source: rfqRecord.source,
          attachmentCount: rfqRecord.attachments?.length || 0,
        },
      });

      qualification = qualifyDeal({
        fullName: rfqRecord.fullName,
        companyName: rfqRecord.companyName,
        email: rfqRecord.email,
        phone: rfqRecord.phone,
        productType: rfqRecord.productType,
        quantity: rfqRecord.quantity,
        exportMarket: rfqRecord.exportMarket,
        specifications: rfqRecord.specifications,
        attachments: rfqRecord.attachments,
      });

      await appendDealEvent({
        rfqReference: rfqRecord.id,
        type: 'deal.qualified',
        actor: 'agent:rules-v1',
        summary: `${company} auto-qualified as Tier ${qualification.tier} (${qualification.score}/100)`,
        metadata: { ...qualification },
      });
    } catch (eventError: any) {
      console.warn('[RFQ Submit] Deal event log unavailable:', eventError?.message || eventError);
    }

    // 3. Dispatch Server-Side Transactional Email (Decoupled & Isolated)
    try {
      await sendRfqNotification({
        id: rfqRecord.id,
        fullName: rfqRecord.fullName,
        companyName: rfqRecord.companyName,
        email: rfqRecord.email,
        phone: rfqRecord.phone,
        productType: rfqRecord.productType,
        quantity: rfqRecord.quantity,
        exportMarket: rfqRecord.exportMarket,
        specifications: rfqRecord.specifications,
        source: rfqRecord.source,
        attachments: rfqRecord.attachments,
        submittedAt: rfqRecord.submittedAt,
      });
    } catch {
      // Failure isolation: RFQ record is safe in persistent storage even if notification times out
    }

    res.statusCode = 201;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        success: true,
        message: 'RFQ received and logged with export engineering team.',
        rfq: rfqRecord,
        qualification,
      })
    );
    return;
  } catch (err: any) {
    const msg = err?.message || 'Storage persistence error';
    console.error('[POST /api/rfq/submit] Fail-closed persistence failure:', msg);

    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        success: false,
        error:
          'Database service temporarily unavailable. Your inquiry could not be permanently recorded. Please contact our export desk directly via WhatsApp (+91 90049 62871) or email digitex.studio@gmail.com.',
        code: 'PERSISTENCE_FAILED',
      })
    );
    return;
  }
}
