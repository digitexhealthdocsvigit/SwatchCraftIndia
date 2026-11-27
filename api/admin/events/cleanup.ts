import type { IncomingMessage, ServerResponse } from 'node:http';
import { applyCors, getSessionFromRequest, isTrustedOrigin } from '../../_lib/auth.js';
import {
  getPendingErasureRFQs,
  processPendingErasures,
  MAX_CLEANUP_EXECUTION_MS,
} from '../../_lib/deals-cleanup.js';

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

/**
 * Admin endpoint for discovering and retrying RFQs in 'pending_cleanup' state.
 *
 * GET: Lists outstanding pending cleanups (non-PII identifiers only: rfqReference, erasedAt, erasureStatus).
 * POST: Triggers batch recovery with distributed concurrency locking and bounded batch size.
 */
export default async function handler(req: RequestWithBody, res: ServerResponse) {
  applyCors(req, res, 'GET, POST, OPTIONS', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  // Reject cross-origin mutations
  if (req.method === 'POST' && !isTrustedOrigin(req)) {
    res.statusCode = 403;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ error: 'Forbidden: untrusted origin' }));
    return;
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  // Admin authentication required
  const authResult = getSessionFromRequest(req);
  if (!authResult.valid) {
    res.statusCode = 401;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ error: 'Unauthorized: Admin session required' }));
    return;
  }

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const parsedUrl = new URL(req.url || '/', 'http://localhost');
    const limitParam = parsedUrl.searchParams.get('limit');
    let limit = 50;

    if (limitParam !== null) {
      const trimmed = limitParam.trim();
      if (!/^\d+$/.test(trimmed)) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: 'INVALID_PARAMETER: limit must be a positive integer' }));
        return;
      }
      limit = parseInt(trimmed, 10);
      if (limit <= 0) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: 'INVALID_PARAMETER: limit must be a positive integer' }));
        return;
      }
    }

    try {
      const pending = await getPendingErasureRFQs(limit);
      res.statusCode = 200;
      res.end(
        JSON.stringify({
          count: pending.length,
          limit: Math.min(limit, 100),
          pending,
        })
      );
    } catch (err: any) {
      console.error('[cleanup endpoint] GET pending error:', err?.message || err);
      res.statusCode = 503;
      res.end(
        JSON.stringify({
          error: 'STORAGE_UNAVAILABLE: Database unavailable during pending discovery',
        })
      );
    }
    return;
  }

  if (req.method === 'POST') {
    const payload = req.body || (await parseJsonBody(req));
    let batchSize = 10;

    if (payload.batchSize !== undefined) {
      if (
        typeof payload.batchSize === 'string'
          ? !/^\d+$/.test(payload.batchSize.trim())
          : typeof payload.batchSize !== 'number' ||
            !Number.isInteger(payload.batchSize) ||
            payload.batchSize <= 0
      ) {
        res.statusCode = 400;
        res.end(
          JSON.stringify({ error: 'INVALID_PARAMETER: batchSize must be a positive integer' })
        );
        return;
      }
      batchSize =
        typeof payload.batchSize === 'string'
          ? parseInt(payload.batchSize.trim(), 10)
          : payload.batchSize;
      if (batchSize <= 0) {
        res.statusCode = 400;
        res.end(
          JSON.stringify({ error: 'INVALID_PARAMETER: batchSize must be a positive integer' })
        );
        return;
      }
    }

    let maxExecutionMs: number | undefined;
    if (payload.maxExecutionMs !== undefined) {
      if (
        typeof payload.maxExecutionMs !== 'number' ||
        !Number.isFinite(payload.maxExecutionMs) ||
        payload.maxExecutionMs <= 0
      ) {
        res.statusCode = 400;
        res.end(
          JSON.stringify({ error: 'INVALID_PARAMETER: maxExecutionMs must be a positive number' })
        );
        return;
      }
      maxExecutionMs = Math.min(payload.maxExecutionMs, MAX_CLEANUP_EXECUTION_MS);
    }

    try {
      const result = await processPendingErasures({
        batchSize,
        operatorEmail: authResult.email || 'admin:recovery',
        maxExecutionMs,
      });

      res.statusCode = 200;
      res.end(JSON.stringify(result));
    } catch (err: any) {
      console.error('[cleanup endpoint] POST recovery error:', err?.message || err);
      res.statusCode = 503;
      res.end(
        JSON.stringify({
          error: 'STORAGE_UNAVAILABLE: Database unavailable during recovery processing',
        })
      );
    }
    return;
  }
}
