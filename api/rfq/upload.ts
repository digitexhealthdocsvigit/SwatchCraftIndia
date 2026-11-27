import type { IncomingMessage, ServerResponse } from 'node:http';
import { applyCors } from '../_lib/auth.js';
import {
  addAttachment,
  ALLOWED_ATTACHMENT_MIME_TYPES,
  checkUploadRateLimit,
  DISALLOWED_ATTACHMENT_EXTENSIONS,
  formatBytes,
  isProductionEnvironment,
  isSupabaseConfigured,
  isValidAttachmentStoragePath,
  MAX_ATTACHMENT_SIZE_BYTES,
  MAX_ATTACHMENTS_PER_RFQ,
  RFQ_ATTACHMENTS_BUCKET,
} from '../_lib/store.js';

interface RequestWithBody extends IncomingMessage {
  body?: any;
}

const MIME_TO_DEFAULT_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
};

const ALLOWED_SAFE_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.mp4',
  '.webm',
  '.mov',
]);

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

function getClientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return forwarded[0].trim();
  }
  return req.socket?.remoteAddress || '127.0.0.1';
}

function resolveSafeExtension(cleanFileName: string, normalizedMime: string): string {
  const extMatch = cleanFileName.toLowerCase().match(/\.[a-z0-9]+$/);
  if (extMatch && ALLOWED_SAFE_EXTENSIONS.has(extMatch[0])) {
    return extMatch[0];
  }
  return MIME_TO_DEFAULT_EXT[normalizedMime] || (normalizedMime.startsWith('video/') ? '.mp4' : '.jpg');
}

/**
 * Handles signed direct-to-storage upload URL creation (`POST /api/rfq/upload-url`
 * or `POST /api/rfq/upload` with `action: 'presign'`).
 */
export async function handleUploadIntent(
  req: RequestWithBody,
  res: ServerResponse,
  parsedPayload?: any
): Promise<void> {
  const ip = getClientIp(req);
  const rateLimit = checkUploadRateLimit(ip);
  if (!rateLimit.allowed) {
    res.statusCode = 429;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Retry-After', String(rateLimit.retryAfterSeconds || 60));
    res.end(
      JSON.stringify({
        error: 'Too many upload requests from this IP. Please wait before trying again.',
        code: 'RATE_LIMITED',
        retryAfterSeconds: rateLimit.retryAfterSeconds || 60,
      })
    );
    return;
  }

  const payload = parsedPayload || req.body || (await parseJsonBody(req));
  const rawFileName = payload.fileName;
  const rawMimeType = payload.mimeType;
  const rawFileSize = payload.fileSize ?? payload.sizeBytes;
  const rawFileCount = payload.fileCount ?? payload.attachmentCount;

  if (!rawFileName || typeof rawFileName !== 'string' || !rawMimeType || typeof rawMimeType !== 'string') {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'Missing required upload intent parameters: fileName, mimeType, and fileSize are required.',
      })
    );
    return;
  }

  // Reject any attempt to supply path traversal in fileName or override bucket/storagePath maliciously
  if (
    rawFileName.includes('..') ||
    rawFileName.includes('/') ||
    rawFileName.includes('\\') ||
    rawFileName.includes('\0')
  ) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'Invalid fileName: path separators and traversal sequences are not permitted.',
        code: 'INVALID_FILENAME',
      })
    );
    return;
  }

  if (payload.bucket !== undefined && payload.bucket !== RFQ_ATTACHMENTS_BUCKET) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: `Invalid target bucket. Uploads are restricted to '${RFQ_ATTACHMENTS_BUCKET}'.`,
        code: 'INVALID_BUCKET',
      })
    );
    return;
  }

  if (payload.storagePath !== undefined && !isValidAttachmentStoragePath(payload.storagePath)) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'Invalid storagePath parameter.',
        code: 'INVALID_STORAGE_PATH',
      })
    );
    return;
  }

  if (rawFileCount !== undefined) {
    const fileCount = Number(rawFileCount);
    if (!Number.isFinite(fileCount) || fileCount < 1 || fileCount > MAX_ATTACHMENTS_PER_RFQ) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: `Attachment limit exceeded: maximum ${MAX_ATTACHMENTS_PER_RFQ} files per RFQ.`,
          code: 'MAX_FILES_EXCEEDED',
        })
      );
      return;
    }
  }

  const cleanFileName = String(rawFileName).trim().replace(/[^\w.-]/g, '_');
  const lowerName = cleanFileName.toLowerCase();

  const isDisallowedExt = DISALLOWED_ATTACHMENT_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (isDisallowedExt) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'File type rejected: Files with this extension are not permitted for security reasons.',
        code: 'DISALLOWED_EXTENSION',
      })
    );
    return;
  }

  const normalizedMime = String(rawMimeType).trim().toLowerCase();
  if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(normalizedMime)) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: `Unsupported MIME type: '${normalizedMime}'. Allowed types: JPEG, PNG, WEBP, MP4, WEBM, QuickTime MOV.`,
        code: 'UNSUPPORTED_MIME_TYPE',
      })
    );
    return;
  }

  const sizeBytes = Number(rawFileSize);
  if (rawFileSize === undefined || rawFileSize === null || !Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'Invalid file size: a positive fileSize in bytes is required.',
        code: 'INVALID_FILE_SIZE',
      })
    );
    return;
  }

  if (sizeBytes > MAX_ATTACHMENT_SIZE_BYTES) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: `File size exceeds 25 MB limit. Requested size: ${formatBytes(sizeBytes)}.`,
        code: 'FILE_TOO_LARGE',
      })
    );
    return;
  }

  const inProd = isProductionEnvironment();
  const configured = isSupabaseConfigured();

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
  const ext = resolveSafeExtension(cleanFileName, normalizedMime);
  const storagePath = `attachments/${id}${ext}`;

  if (!isValidAttachmentStoragePath(storagePath)) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Generated storage path failed safety validation.' }));
    return;
  }

  if (configured) {
    const supabaseUrl = process.env.SUPABASE_URL!;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

    try {
      const signRes = await fetch(
        `${supabaseUrl}/storage/v1/object/upload/sign/${RFQ_ATTACHMENTS_BUCKET}/${storagePath}`,
        {
          method: 'POST',
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ expiresIn: 300, upsert: false }),
        }
      );

      if (!signRes.ok) {
        const errText = await signRes.text().catch(() => 'Storage presign error');
        console.error(`[Supabase Storage] Presign failed HTTP ${signRes.status}: ${errText}`);
        res.statusCode = 503;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            success: false,
            error: 'Failed to create signed upload target in object storage.',
            code: 'STORAGE_PRESIGN_ERROR',
          })
        );
        return;
      }

      const signJson: any = await signRes.json().catch(() => ({}));
      const rawSignedUrl = String(signJson?.signedURL || signJson?.signedUrl || signJson?.url || '');
      const token = typeof signJson?.token === 'string' ? signJson.token : undefined;

      let uploadUrl: string;
      if (rawSignedUrl.startsWith('http://') || rawSignedUrl.startsWith('https://')) {
        uploadUrl = rawSignedUrl;
      } else if (rawSignedUrl.startsWith('/object/')) {
        uploadUrl = `${supabaseUrl}/storage/v1${rawSignedUrl}`;
      } else if (rawSignedUrl.startsWith('/storage/v1/')) {
        uploadUrl = `${supabaseUrl}${rawSignedUrl}`;
      } else {
        uploadUrl = `${supabaseUrl}/storage/v1/object/upload/sign/${RFQ_ATTACHMENTS_BUCKET}/${storagePath}${
          token ? `?token=${encodeURIComponent(token)}` : ''
        }`;
      }

      const attachment = addAttachment({
        id,
        name: cleanFileName,
        type,
        mimeType: normalizedMime,
        sizeBytes,
        sizeFormatted: formatBytes(sizeBytes),
        storagePath,
      });

      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(
        JSON.stringify({
          success: true,
          mode: 'signed',
          uploadUrl,
          method: 'PUT',
          token,
          bucket: RFQ_ATTACHMENTS_BUCKET,
          storagePath,
          expiresIn: 300,
          maxBytes: MAX_ATTACHMENT_SIZE_BYTES,
          attachment: {
            id: attachment.id,
            name: attachment.name,
            type: attachment.type,
            mimeType: attachment.mimeType,
            sizeBytes: attachment.sizeBytes,
            sizeFormatted: attachment.sizeFormatted,
            storagePath: attachment.storagePath,
            bucket: RFQ_ATTACHMENTS_BUCKET,
          },
        })
      );
      return;
    } catch (err: any) {
      console.error('[Supabase Storage] Network presign error:', err?.message || err);
      res.statusCode = 503;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          success: false,
          error: 'Storage network unreachable while creating signed upload URL.',
          code: 'STORAGE_NETWORK_ERROR',
        })
      );
      return;
    }
  }

  // Non-production local/test fallback when Supabase is not configured
  const attachment = addAttachment({
    id,
    name: cleanFileName,
    type,
    mimeType: normalizedMime,
    sizeBytes,
    sizeFormatted: formatBytes(sizeBytes),
    storagePath,
  });

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(
    JSON.stringify({
      success: true,
      mode: 'fallback',
      uploadUrl: '/api/rfq/upload',
      method: 'POST',
      bucket: RFQ_ATTACHMENTS_BUCKET,
      storagePath,
      expiresIn: 300,
      maxBytes: MAX_ATTACHMENT_SIZE_BYTES,
      attachment: {
        id: attachment.id,
        name: attachment.name,
        type: attachment.type,
        mimeType: attachment.mimeType,
        sizeBytes: attachment.sizeBytes,
        sizeFormatted: attachment.sizeFormatted,
        storagePath: attachment.storagePath,
        bucket: RFQ_ATTACHMENTS_BUCKET,
      },
    })
  );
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

  // Support upload-intent / presign mode directly on /api/rfq/upload when action === 'presign'
  if (
    payload.action === 'presign' ||
    payload.mode === 'presign' ||
    (!payload.dataBase64 && (payload.fileSize !== undefined || payload.sizeBytes !== undefined))
  ) {
    await handleUploadIntent(req, res, payload);
    return;
  }

  // Enforce IP rate limiting on direct base64 upload requests as well
  const ip = getClientIp(req);
  const rateLimit = checkUploadRateLimit(ip);
  if (!rateLimit.allowed) {
    res.statusCode = 429;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Retry-After', String(rateLimit.retryAfterSeconds || 60));
    res.end(
      JSON.stringify({
        error: 'Too many upload requests from this IP. Please wait before trying again.',
        code: 'RATE_LIMITED',
        retryAfterSeconds: rateLimit.retryAfterSeconds || 60,
      })
    );
    return;
  }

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

  if (
    String(fileName).includes('..') ||
    String(fileName).includes('/') ||
    String(fileName).includes('\\') ||
    String(fileName).includes('\0')
  ) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'Invalid fileName: path separators and traversal sequences are not permitted.',
      })
    );
    return;
  }

  // Sanitize filename and check extension
  const cleanFileName = String(fileName).trim().replace(/[^\w.-]/g, '_');
  const lowerName = cleanFileName.toLowerCase();

  const isDisallowedExt = DISALLOWED_ATTACHMENT_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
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
  if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(normalizedMime)) {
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
  const rawBase64 = String(dataBase64).replace(/^data:[^;]+;base64,/, '');
  const bufferLength = Math.ceil((rawBase64.length * 3) / 4);

  if (bufferLength > MAX_ATTACHMENT_SIZE_BYTES) {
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
  const ext = resolveSafeExtension(cleanFileName, normalizedMime);
  const storagePath = `attachments/${id}${ext}`;

  // If Supabase is configured, upload genuine binary payload to Supabase Storage
  if (configured) {
    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const fileBuffer = Buffer.from(rawBase64, 'base64');

    try {
      const uploadRes = await fetch(
        `${supabaseUrl}/storage/v1/object/${RFQ_ATTACHMENTS_BUCKET}/${storagePath}`,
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
