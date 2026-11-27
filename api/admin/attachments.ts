import type { IncomingMessage, ServerResponse } from 'node:http';
import { getSessionFromRequest, applyCors } from '../_lib/auth.js';
import {
  retrieveAttachmentById,
  getAttachmentById,
  isSupabaseConfigured,
  isValidAttachmentStoragePath,
} from '../_lib/store.js';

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

  // 1. Verify Admin Authentication
  const authResult = getSessionFromRequest(req);

  if (!authResult.valid) {
    res.statusCode = 401;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Unauthorized: Admin session required' }));
    return;
  }

  // 2. Parse attachment ID from query parameter
  const parsedUrl = new URL(req.url || '/', 'http://localhost');
  const attachmentId = parsedUrl.searchParams.get('id');

  if (!attachmentId) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Missing required query parameter: id' }));
    return;
  }

  // 3. Find attachment record (checking record existence, parent existence, and parent erasure state)
  let attachment;
  try {
    attachment = await retrieveAttachmentById(attachmentId);
  } catch (err: any) {
    console.error('[GET /api/admin/attachments] Storage lookup failure:', err?.message || err);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(
      JSON.stringify({
        error: 'Service Unavailable: Storage lookup failed',
        code: 'STORAGE_UNAVAILABLE',
      })
    );
    return;
  }

  if (!attachment) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ error: 'Attachment not found', code: 'ATTACHMENT_NOT_FOUND' }));
    return;
  }

  if (attachment.isParentErased) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(
      JSON.stringify({
        error: 'Attachment not found: parent RFQ has been erased',
        code: 'PARENT_ERASED',
      })
    );
    return;
  }

  if (attachment.isOrphan || !attachment.rfqId) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(
      JSON.stringify({
        error: 'Attachment not found: missing parent RFQ association',
        code: 'ORPHAN_ATTACHMENT',
      })
    );
    return;
  }

  const download = parsedUrl.searchParams.get('download') === 'true';
  const disposition = download ? 'attachment' : 'inline';
  const safeFileName = String(attachment.name || 'attachment').replace(/["\\\r\n]/g, '_');

  if (attachment.storagePath && !isValidAttachmentStoragePath(attachment.storagePath)) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(
      JSON.stringify({
        error: 'Invalid attachment storage path',
        code: 'INVALID_STORAGE_PATH',
      })
    );
    return;
  }

  // 4. If Supabase is configured and file is in Supabase Storage, fetch authenticated stream
  if (isSupabaseConfigured() && attachment.storagePath) {
    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    try {
      const storageRes = await fetch(
        `${supabaseUrl}/storage/v1/object/authenticated/rfq-attachments/${attachment.storagePath}`,
        {
          headers: {
            apikey: serviceKey!,
            Authorization: `Bearer ${serviceKey}`,
          },
        }
      );

      if (storageRes.ok) {
        const arrayBuf = await storageRes.arrayBuffer();
        const buffer = Buffer.from(arrayBuf);
        res.statusCode = 200;
        res.setHeader('Content-Type', attachment.mimeType);
        res.setHeader('Content-Length', buffer.length);
        res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
        res.setHeader('Content-Disposition', `${disposition}; filename="${safeFileName}"`);
        res.end(buffer);
        return;
      }

      if (storageRes.status === 404) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');
        res.end(
          JSON.stringify({
            error: 'Attachment file not found in storage',
            code: 'STORAGE_OBJECT_NOT_FOUND',
          })
        );
        return;
      }

      res.statusCode = 503;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(
        JSON.stringify({
          error: 'Failed to stream storage object',
          code: 'STORAGE_STREAM_ERROR',
        })
      );
      return;
    } catch (err: any) {
      console.warn('[Supabase Storage] Stream fetch error:', err?.message || err);
      res.statusCode = 503;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(
        JSON.stringify({
          error: 'Storage stream connection failed',
          code: 'STORAGE_STREAM_TIMEOUT',
        })
      );
      return;
    }
  }

  // 5. Fallback to local memory buffer if available
  if (attachment.dataBase64) {
    const fileBuffer = Buffer.from(attachment.dataBase64, 'base64');
    res.statusCode = 200;
    res.setHeader('Content-Type', attachment.mimeType);
    res.setHeader('Content-Length', fileBuffer.length);
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    res.setHeader('Content-Disposition', `${disposition}; filename="${safeFileName}"`);
    res.end(fileBuffer);
    return;
  }

  // If no buffer found, return metadata
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(
    JSON.stringify({
      success: true,
      attachment: {
        id: attachment.id,
        name: attachment.name,
        type: attachment.type,
        mimeType: attachment.mimeType,
        sizeFormatted: attachment.sizeFormatted,
        storagePath: attachment.storagePath,
      },
    })
  );
}
