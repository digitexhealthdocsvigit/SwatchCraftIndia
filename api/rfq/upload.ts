import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  addAttachment,
  formatBytes,
  isProductionEnvironment,
  isSupabaseConfigured,
} from '../_lib/store.js';

interface RequestWithBody extends IncomingMessage {
  body?: any;
}

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

const DISALLOWED_EXTENSIONS = [
  '.exe',
  '.sh',
  '.php',
  '.svg',
  '.bat',
  '.cmd',
  '.js',
  '.py',
  '.html',
  '.htm',
  '.jar',
  '.vbs',
];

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
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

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
  const { fileName, mimeType, dataBase64 } = payload;

  if (!fileName || !mimeType || !dataBase64) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'Missing required upload parameters: fileName, mimeType, and dataBase64 are required.',
      })
    );
    return;
  }

  // Sanitize filename and check extension
  const cleanFileName = String(fileName).trim().replace(/[^\w.-]/g, '_');
  const lowerName = cleanFileName.toLowerCase();

  const isDisallowedExt = DISALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (isDisallowedExt) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: `File type rejected: Files with this extension are not permitted for security reasons.`,
      })
    );
    return;
  }

  // Validate MIME type
  const normalizedMime = String(mimeType).trim().toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: `Unsupported MIME type: '${normalizedMime}'. Allowed types: JPEG, PNG, WEBP, MP4, WEBM, QuickTime MOV.`,
      })
    );
    return;
  }

  // Calculate binary size from base64 string
  const rawBase64 = dataBase64.replace(/^data:[^;]+;base64,/, '');
  const bufferLength = Math.ceil((rawBase64.length * 3) / 4);

  if (bufferLength > MAX_FILE_SIZE_BYTES) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: `File size exceeds 25 MB limit. Uploaded size: ${formatBytes(bufferLength)}.`,
      })
    );
    return;
  }

  const inProd = isProductionEnvironment();
  const configured = isSupabaseConfigured();

  // Fail-closed in production if storage credentials missing
  if (inProd && !configured) {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        success: false,
        error:
          'Media storage backend is unconfigured. Upload rejected to prevent unpersisted file loss.',
        code: 'STORAGE_UNCONFIGURED',
      })
    );
    return;
  }

  const type: 'image' | 'video' = normalizedMime.startsWith('video/') ? 'video' : 'image';
  const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const extMatch = cleanFileName.match(/\.[a-zA-Z0-9]+$/);
  const ext = extMatch ? extMatch[0] : type === 'video' ? '.mp4' : '.jpg';
  const storagePath = `attachments/${id}${ext}`;

  // If Supabase is configured, upload genuine binary payload to Supabase Storage
  if (configured) {
    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const fileBuffer = Buffer.from(rawBase64, 'base64');

    try {
      const uploadRes = await fetch(
        `${supabaseUrl}/storage/v1/object/rfq-attachments/${storagePath}`,
        {
          method: 'POST',
          headers: {
            apikey: serviceKey!,
            Authorization: `Bearer ${serviceKey}`,
            'Content-Type': normalizedMime,
          },
          body: fileBuffer,
        }
      );

      if (!uploadRes.ok) {
        const errText = await uploadRes.text().catch(() => 'Storage upload error');
        console.error(`[Supabase Storage] Upload failed HTTP ${uploadRes.status}: ${errText}`);
        if (inProd) {
          res.statusCode = 503;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              success: false,
              error: 'Failed to upload attachment to object storage.',
              code: 'STORAGE_UPLOAD_ERROR',
            })
          );
          return;
        }
      }
    } catch (err: any) {
      console.error('[Supabase Storage] Network upload error:', err?.message || err);
      if (inProd) {
        res.statusCode = 503;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            success: false,
            error: 'Storage network unreachable.',
            code: 'STORAGE_NETWORK_ERROR',
          })
        );
        return;
      }
    }
  }

  // Register attachment in store
  const attachment = addAttachment({
    id,
    name: cleanFileName,
    type,
    mimeType: normalizedMime,
    sizeBytes: bufferLength,
    sizeFormatted: formatBytes(bufferLength),
    storagePath,
    dataBase64: rawBase64,
  });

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
        sizeBytes: attachment.sizeBytes,
        sizeFormatted: attachment.sizeFormatted,
        storagePath: attachment.storagePath,
      },
    })
  );
}
