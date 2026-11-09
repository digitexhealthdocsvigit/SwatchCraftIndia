import type { IncomingMessage, ServerResponse } from 'node:http';
import { parseCookies, verifySessionToken } from '../_lib/auth.js';
import { getAttachmentById, isSupabaseConfigured } from '../_lib/store.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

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
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies.samplinghub_admin_token;
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  const authResult = verifySessionToken(cookieToken || bearerToken);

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

  // 3. Find attachment record
  const attachment = getAttachmentById(attachmentId);
  if (!attachment) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Attachment not found' }));
    return;
  }

  const download = parsedUrl.searchParams.get('download') === 'true';
  const disposition = download ? 'attachment' : 'inline';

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
        res.setHeader('Cache-Control', 'private, max-age=3600');
        res.setHeader('Content-Disposition', `${disposition}; filename="${attachment.name}"`);
        res.end(buffer);
        return;
      }
    } catch (err: any) {
      console.warn('[Supabase Storage] Stream fetch error, falling back to local store:', err?.message || err);
    }
  }

  // 5. Fallback to local memory buffer if available
  if (attachment.dataBase64) {
    const fileBuffer = Buffer.from(attachment.dataBase64, 'base64');
    res.statusCode = 200;
    res.setHeader('Content-Type', attachment.mimeType);
    res.setHeader('Content-Length', fileBuffer.length);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.setHeader('Content-Disposition', `${disposition}; filename="${attachment.name}"`);
    res.end(fileBuffer);
    return;
  }

  // If no buffer found, return metadata
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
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
