import type { IncomingMessage, ServerResponse } from 'node:http';
import { applyCors, getSessionFromRequest } from '../_lib/auth.js';
import { listDealEvents, isValidRfqReference } from '../_lib/events.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  applyCors(req, res, 'GET, OPTIONS', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'GET') {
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

  const parsedUrl = new URL(req.url || '/', 'http://localhost');
  const limitParam = Number(parsedUrl.searchParams.get('limit'));
  const sinceParam = parsedUrl.searchParams.get('since') || undefined;
  const rfqReference = parsedUrl.searchParams.get('rfq') || undefined;

  if (sinceParam && !Number.isFinite(Date.parse(sinceParam))) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Invalid since timestamp (ISO 8601 required)' }));
    return;
  }

  if (rfqReference && !isValidRfqReference(rfqReference)) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'Invalid rfq reference',
        code: 'VALIDATION_INVALID_RFQ_REFERENCE',
      })
    );
    return;
  }

  try {
    const events = await listDealEvents({
      limit: Number.isFinite(limitParam) && limitParam > 0 ? limitParam : 30,
      since: sinceParam,
      rfqReference,
    });

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ success: true, count: events.length, events }));
  } catch (err: any) {
    console.error('[GET /api/admin/events] Deal event log unavailable:', err?.message || err);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(
      JSON.stringify({
        success: false,
        error: 'Deal activity log is unavailable.',
        code: 'EVENT_LOG_UNAVAILABLE',
      })
    );
  }
}
