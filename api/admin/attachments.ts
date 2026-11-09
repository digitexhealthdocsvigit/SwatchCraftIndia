import type { IncomingMessage, ServerResponse } from 'node:http';
import { parseCookies, verifySessionToken } from '../_lib/auth.js';
import { getAttachmentById } from '../_lib/store.js';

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

  // 4. Return binary stream or file metadata
  if (attachment.dataBase64) {
    const fileBuffer = Buffer.from(attachment.dataBase64, 'base64');
    res.statusCode = 200;
    res.setHeader('Content-Type', attachment.mimeType);
    res.setHeader('Content-Length', fileBuffer.length);
    res.setHeader('Cache-Control', 'private, max-age=3600');

    const download = parsedUrl.searchParams.get('download') === 'true';
    const disposition = download ? 'attachment' : 'inline';
    res.setHeader('Content-Disposition', `${disposition}; filename="${attachment.name}"`);

    res.end(fileBuffer);
    return;
  }

  // If no base64 buffer (e.g. Supabase storage path), return JSON metadata with path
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
