import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export interface StoredAttachment {
  id: string;
  rfqId?: string;
  name: string;
  type: 'image' | 'video';
  mimeType: string;
  sizeBytes: number;
  sizeFormatted: string;
  storagePath: string;
  dataBase64?: string; // Stored in dev/fallback mode
  createdAt: string;
}

export interface StoredRFQ {
  id: string;
  fullName: string;
  companyName: string;
  email: string;
  phone?: string;
  productType: string;
  quantity: string;
  exportMarket?: string;
  specifications?: string;
  source?: string;
  attachments?: Array<{
    id?: string;
    name: string;
    type: string;
    mimeType?: string;
    sizeBytes?: number;
    sizeFormatted: string;
    storagePath?: string;
    downloadUrl?: string;
  }>;
  submittedAt: string;
  status: 'New' | 'Under Review' | 'Qualified' | 'Quotation Sent' | 'Won' | 'Lost';
  estimatedValueUsd?: number;
  internalNotes?: string[];
  partnerAssigned?: string;
  closedAt?: string;
  legalHold?: boolean;
  isErased?: boolean;
  erasedAt?: string;
  erasureStatus?: 'pending_cleanup' | 'complete' | 'failed' | null;
  erasureReason?: string | null;
  cleanupClaimedAt?: string | null;
  cleanupOwner?: string | null;
}

const SEED_RFQS: StoredRFQ[] = [
  {
    id: 'RFQ-2026-9041',
    fullName: 'Marco Moretti',
    companyName: 'Moretti Tessuti Milano',
    email: 'm.moretti@morettitessuti.it',
    phone: '+39 02 8945 2201',
    productType: 'Hardbound Wallpaper Catalogs',
    quantity: '120 Units (45x45 cm)',
    exportMarket: 'European Union (Italy)',
    specifications:
      'Heavy 420 GSM embossed vinyl sheets with room-scene visualizer separator sheets, gold debossed linen covers.',
    submittedAt: new Date(Date.now() - 1000 * 60 * 85).toISOString(),
    status: 'Under Review',
    estimatedValueUsd: 14500,
    internalNotes: ['Sample rolls arriving from Como next week for repeat registration test.'],
    partnerAssigned: 'Unit A - Precision Bookbinding',
  },
  {
    id: 'RFQ-2026-8874',
    fullName: 'Sarah Jenkins',
    companyName: 'HighPoint Architectural Fabrics LLC',
    email: 's.jenkins@highpointfabrics.com',
    phone: '+1 336 884 9200',
    productType: 'Upholstery Swatch Books',
    quantity: '250 Units',
    exportMarket: 'United States',
    specifications:
      '3mm Kappa board, navy buckram with matte silver foil, 4-tier waterfall layout inside.',
    submittedAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
    status: 'Quotation Sent',
    estimatedValueUsd: 19800,
    internalNotes: ['Commercial invoice sent with DDP air freight via FedEx.'],
    partnerAssigned: 'Unit B - Automated Pinking & Mounting',
  },
  {
    id: 'RFQ-2026-7612',
    fullName: 'Tariq Al-Mansoor',
    companyName: 'Emirates Interior Furnishings Dubai',
    email: 'tariq@emiratesfurnishings.ae',
    phone: '+971 4 332 9918',
    productType: 'Cascading Waterfall Hangers',
    quantity: '800 Units',
    exportMarket: 'United Arab Emirates',
    specifications:
      'Custom curved plastic hooks with brushed brass finish and full-color 400 GSM header cards.',
    submittedAt: new Date(Date.now() - 1000 * 60 * 60 * 22).toISOString(),
    status: 'New',
    estimatedValueUsd: 11200,
    internalNotes: ['Requested sample swatch hook express to Jebel Ali.'],
  },
];

const TMP_FILE = path.join(os.tmpdir(), 'samplinghub_rfqs.json');
const ATTACHMENTS_TMP_FILE = path.join(os.tmpdir(), 'samplinghub_attachments.json');

// In-memory cache across serverless warm starts
let memoryStore: StoredRFQ[] = [...SEED_RFQS];
let attachmentStore: StoredAttachment[] = [];

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const MAX_ATTACHMENT_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_ATTACHMENTS_PER_RFQ = 5;
export const RFQ_ATTACHMENTS_BUCKET = 'rfq-attachments';

export const ALLOWED_ATTACHMENT_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

export const DISALLOWED_ATTACHMENT_EXTENSIONS = [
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

const SAFE_STORAGE_PATH_REGEX =
  /^attachments\/[a-zA-Z0-9][a-zA-Z0-9_-]*\.(jpg|jpeg|png|webp|mp4|webm|mov|pdf|bin)$/;

/**
 * Validates that an attachment storagePath is strictly scoped to the `attachments/`
 * prefix inside the private `rfq-attachments` bucket and contains no path traversal,
 * directory escapes, or unexpected extensions.
 */
export function isValidAttachmentStoragePath(storagePath: unknown): storagePath is string {
  if (typeof storagePath !== 'string') return false;
  const trimmed = storagePath.trim();
  if (!trimmed || trimmed !== storagePath) return false;
  if (trimmed.length < 14 || trimmed.length > 200) return false;
  if (
    trimmed.includes('..') ||
    trimmed.includes('\\') ||
    trimmed.includes('//') ||
    trimmed.includes('\0') ||
    trimmed.startsWith('/')
  ) {
    return false;
  }
  return SAFE_STORAGE_PATH_REGEX.test(trimmed);
}

// -----------------------------------------------------------------------------
// UPLOAD RATE LIMITING (P0-3 Abuse Protection)
// -----------------------------------------------------------------------------
const UPLOAD_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const UPLOAD_RATE_LIMIT_MAX_REQUESTS = 20; // 20 upload intents/uploads per 15 min per IP
const uploadAttemptsByIp = new Map<string, { count: number; firstAttemptAt: number }>();

export function checkUploadRateLimit(ip: string): {
  allowed: boolean;
  retryAfterSeconds?: number;
  remaining: number;
} {
  const now = Date.now();
  const key = (ip || 'unknown').trim() || 'unknown';
  const record = uploadAttemptsByIp.get(key);

  if (!record || now - record.firstAttemptAt > UPLOAD_RATE_LIMIT_WINDOW_MS) {
    uploadAttemptsByIp.set(key, { count: 1, firstAttemptAt: now });
    return { allowed: true, remaining: UPLOAD_RATE_LIMIT_MAX_REQUESTS - 1 };
  }

  if (record.count >= UPLOAD_RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((UPLOAD_RATE_LIMIT_WINDOW_MS - (now - record.firstAttemptAt)) / 1000)
    );
    return { allowed: false, retryAfterSeconds, remaining: 0 };
  }

  record.count += 1;
  uploadAttemptsByIp.set(key, record);
  return { allowed: true, remaining: UPLOAD_RATE_LIMIT_MAX_REQUESTS - record.count };
}

export function resetUploadRateLimit(): void {
  uploadAttemptsByIp.clear();
}

export function isProductionEnvironment(): boolean {
  return (
    process.env.NODE_ENV === 'production' ||
    process.env.VERCEL_ENV === 'production' ||
    process.env.VERCEL === '1' ||
    process.env.STRICT_PERSISTENCE === 'true'
  );
}

export function isSupabaseConfigured(): boolean {
  return !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function loadFromFile() {
  try {
    if (fs.existsSync(TMP_FILE)) {
      const data = fs.readFileSync(TMP_FILE, 'utf8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) {
        memoryStore = parsed;
      }
    }
  } catch {
    // Fall back to memoryStore
  }

  try {
    if (fs.existsSync(ATTACHMENTS_TMP_FILE)) {
      const data = fs.readFileSync(ATTACHMENTS_TMP_FILE, 'utf8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        attachmentStore = parsed;
      }
    }
  } catch {
    // Fall back to attachmentStore
  }
}

function saveToFile() {
  try {
    fs.writeFileSync(TMP_FILE, JSON.stringify(memoryStore, null, 2), 'utf8');
  } catch {
    // Non-fatal if tmp write fails in restricted sandbox
  }
}

function saveAttachmentsToFile() {
  try {
    fs.writeFileSync(ATTACHMENTS_TMP_FILE, JSON.stringify(attachmentStore, null, 2), 'utf8');
  } catch {
    // Non-fatal
  }
}

loadFromFile();

// -----------------------------------------------------------------------------
// GENUINE SUPABASE POSTGREST REST CLIENT
// -----------------------------------------------------------------------------

function getSupabaseHeaders(): Record<string, string> {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  };
}

async function supabaseInsertRFQ(
  rfqData: Omit<StoredRFQ, 'id' | 'submittedAt' | 'status'> & { id?: string }
): Promise<StoredRFQ> {
  const url = process.env.SUPABASE_URL;
  if (!url) throw new Error('Missing SUPABASE_URL');

  const refId =
    rfqData.id || `RFQ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const row = {
    reference_id: refId,
    full_name: rfqData.fullName,
    company_name: rfqData.companyName || rfqData.fullName,
    email: rfqData.email,
    phone: rfqData.phone || null,
    product_category: rfqData.productType,
    quantity: rfqData.quantity,
    destination_country: rfqData.exportMarket || 'International Export',
    specifications: rfqData.specifications || null,
    source: rfqData.source || 'Website RFQ Form',
    status: 'New',
    internal_notes: [],
  };

  const res = await fetch(`${url}/rest/v1/rfqs`, {
    method: 'POST',
    headers: getSupabaseHeaders(),
    body: JSON.stringify(row),
  });

  if (!res.ok) {
    const errorText = await res.text().catch(() => 'Unknown PostgREST error');
    console.error(`[Supabase Store] RFQ insert failed HTTP ${res.status}: ${errorText}`);
    throw new Error(`STORAGE_ERROR: Database insert failed with status ${res.status}`);
  }

  const insertedRows = await res.json();
  const inserted = Array.isArray(insertedRows) ? insertedRows[0] : insertedRows;
  const dbRfqId = inserted?.id;

  // If attachments are present, insert them linked to the parent RFQ UUID
  if (Array.isArray(rfqData.attachments) && rfqData.attachments.length > 0 && dbRfqId) {
    const attachmentRows = rfqData.attachments.map((att) => ({
      rfq_id: dbRfqId,
      file_name: att.name,
      file_type: att.type === 'video' ? 'video' : 'image',
      mime_type: att.mimeType || (att.type === 'video' ? 'video/mp4' : 'image/jpeg'),
      file_size_bytes: att.sizeBytes || 1024,
      storage_bucket: 'rfq-attachments',
      storage_path: att.storagePath || `attachments/${att.id || dbRfqId}.bin`,
    }));

    await fetch(`${url}/rest/v1/rfq_attachments`, {
      method: 'POST',
      headers: getSupabaseHeaders(),
      body: JSON.stringify(attachmentRows),
    }).catch((err) => {
      console.warn('[Supabase Store] Failed to insert relational attachment records:', err);
    });
  }

  return {
    id: inserted.reference_id,
    fullName: inserted.full_name,
    companyName: inserted.company_name,
    email: inserted.email,
    phone: inserted.phone || undefined,
    productType: inserted.product_category,
    quantity: inserted.quantity,
    exportMarket: inserted.destination_country,
    specifications: inserted.specifications || undefined,
    source: inserted.source,
    status: inserted.status,
    submittedAt: inserted.created_at,
    internalNotes: inserted.internal_notes || [],
    attachments: rfqData.attachments,
  };
}

function mapRFQRow(row: any): StoredRFQ {
  const isErased = Boolean(row.is_erased);
  return {
    id: row.reference_id,
    fullName: row.full_name,
    companyName: row.company_name,
    email: row.email,
    phone: row.phone || undefined,
    productType: row.product_category,
    quantity: row.quantity,
    exportMarket: row.destination_country,
    specifications: row.specifications || undefined,
    source: row.source,
    status: row.status,
    submittedAt: row.created_at,
    estimatedValueUsd: row.estimated_value_usd ? Number(row.estimated_value_usd) : undefined,
    internalNotes: row.internal_notes || [],
    partnerAssigned: row.partner_assigned || undefined,
    closedAt: row.closed_at || undefined,
    legalHold: Boolean(row.legal_hold),
    isErased,
    erasedAt: row.erased_at || undefined,
    erasureStatus: row.erasure_status || undefined,
    erasureReason: row.erasure_reason || undefined,
    cleanupClaimedAt: row.cleanup_claimed_at || undefined,
    cleanupOwner: row.cleanup_owner || undefined,
    attachments: isErased
      ? []
      : (row.rfq_attachments || []).map((att: any) => ({
          id: att.id,
          name: att.file_name,
          type: att.file_type,
          mimeType: att.mime_type,
          sizeBytes: Number(att.file_size_bytes),
          sizeFormatted: formatBytes(Number(att.file_size_bytes)),
          storagePath: att.storage_path,
        })),
  };
}

async function supabaseFetchAllRFQs(): Promise<StoredRFQ[]> {
  const url = process.env.SUPABASE_URL;
  if (!url) throw new Error('Missing SUPABASE_URL');

  const res = await fetch(
    `${url}/rest/v1/rfqs?select=*,rfq_attachments(*)&order=created_at.desc`,
    {
      method: 'GET',
      headers: getSupabaseHeaders(),
    }
  );

  if (!res.ok) {
    const errorText = await res.text().catch(() => 'Unknown error');
    console.error(`[Supabase Store] Fetch RFQs failed HTTP ${res.status}: ${errorText}`);
    throw new Error(`STORAGE_ERROR: Failed to fetch RFQs with status ${res.status}`);
  }

  const rows = await res.json();
  return (rows || []).map(mapRFQRow);
}

export interface RFQUpdateFields {
  status?: StoredRFQ['status'];
  internalNotes?: string[];
  estimatedValueUsd?: number;
  partnerAssigned?: string;
  closedAt?: string;
  legalHold?: boolean;
  isErased?: boolean;
  erasedAt?: string;
  erasureStatus?: 'pending_cleanup' | 'complete' | 'failed' | null;
  erasureReason?: string | null;
  cleanupClaimedAt?: string | null;
  cleanupOwner?: string | null;
  fullName?: string;
  companyName?: string;
  email?: string;
  phone?: string | null;
  specifications?: string;
}

async function supabasePatchRFQ(
  id: string,
  updates: RFQUpdateFields
): Promise<StoredRFQ | null> {
  const url = process.env.SUPABASE_URL;
  if (!url) throw new Error('Missing SUPABASE_URL');

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (updates.status !== undefined) patch.status = updates.status;
  if (updates.internalNotes !== undefined) patch.internal_notes = updates.internalNotes;
  if (updates.estimatedValueUsd !== undefined) patch.estimated_value_usd = updates.estimatedValueUsd;
  if (updates.partnerAssigned !== undefined) patch.partner_assigned = updates.partnerAssigned;
  if (updates.closedAt !== undefined) patch.closed_at = updates.closedAt;
  if (updates.legalHold !== undefined) patch.legal_hold = updates.legalHold;
  if (updates.isErased !== undefined) patch.is_erased = updates.isErased;
  if (updates.erasedAt !== undefined) patch.erased_at = updates.erasedAt;
  if (updates.erasureStatus !== undefined) patch.erasure_status = updates.erasureStatus;
  if (updates.erasureReason !== undefined) patch.erasure_reason = updates.erasureReason;
  if (updates.cleanupClaimedAt !== undefined) patch.cleanup_claimed_at = updates.cleanupClaimedAt;
  if (updates.cleanupOwner !== undefined) patch.cleanup_owner = updates.cleanupOwner;
  if (updates.fullName !== undefined) patch.full_name = updates.fullName;
  if (updates.companyName !== undefined) patch.company_name = updates.companyName;
  if (updates.email !== undefined) patch.email = updates.email;
  if (updates.phone !== undefined) patch.phone = updates.phone;
  if (updates.specifications !== undefined) patch.specifications = updates.specifications;

  let res = await fetch(
    `${url}/rest/v1/rfqs?reference_id=eq.${encodeURIComponent(id)}&select=*,rfq_attachments(*)`,
    {
      method: 'PATCH',
      headers: getSupabaseHeaders(),
      body: JSON.stringify(patch),
    }
  );

  if (!res.ok) {
    const errorText = await res.text().catch(() => 'Unknown PostgREST error');
    const hasUnmigratedCol =
      patch.closed_at !== undefined ||
      patch.legal_hold !== undefined ||
      patch.is_erased !== undefined ||
      patch.erased_at !== undefined ||
      patch.erasure_status !== undefined;
    const isColumnError =
      res.status === 400 &&
      (errorText.includes('Could not find') ||
        errorText.includes('column') ||
        errorText.includes('PGRST204'));

    if (hasUnmigratedCol && isColumnError) {
      if (patch.is_erased !== undefined) {
        console.error(
          `[Supabase Store] RFQ erasure failed: missing schema columns from migration 202611120002.`
        );
        throw new Error(
          `SCHEMA_PREREQUISITE_MISSING: Column 'is_erased' is missing. Please apply migration 202611120002_rfqs_erasure_and_closure.sql.`
        );
      }
      console.warn(
        `[Supabase Store] PostgREST schema cache missing closed_at/legal_hold columns; retrying patch without unmigrated columns.`
      );
      delete patch.closed_at;
      delete patch.legal_hold;
      res = await fetch(
        `${url}/rest/v1/rfqs?reference_id=eq.${encodeURIComponent(id)}&select=*,rfq_attachments(*)`,
        {
          method: 'PATCH',
          headers: getSupabaseHeaders(),
          body: JSON.stringify(patch),
        }
      );
    }

    if (!res.ok) {
      const finalError = await res.text().catch(() => 'Unknown PostgREST error');
      console.error(`[Supabase Store] RFQ patch failed HTTP ${res.status}: ${finalError}`);
      throw new Error(`STORAGE_ERROR: Database update failed with status ${res.status}`);
    }
  }

  const rows = await res.json();
  const row = Array.isArray(rows) ? rows[0] : rows;
  return row ? mapRFQRow(row) : null;
}

async function supabaseDeleteRFQ(id: string): Promise<boolean> {
  const url = process.env.SUPABASE_URL;
  if (!url) throw new Error('Missing SUPABASE_URL');

  const res = await fetch(
    `${url}/rest/v1/rfqs?reference_id=eq.${encodeURIComponent(id)}&select=reference_id`,
    {
      method: 'DELETE',
      headers: getSupabaseHeaders(),
    }
  );

  if (!res.ok) {
    const errorText = await res.text().catch(() => 'Unknown PostgREST error');
    console.error(`[Supabase Store] RFQ delete failed HTTP ${res.status}: ${errorText}`);
    throw new Error(`STORAGE_ERROR: Database delete failed with status ${res.status}`);
  }

  const rows = await res.json();
  return Array.isArray(rows) ? rows.length > 0 : Boolean(rows);
}

// -----------------------------------------------------------------------------
// PUBLIC ADAPTER METHODS WITH PRODUCTION FAIL-CLOSED ENFORCEMENT
// -----------------------------------------------------------------------------

/**
 * Persists an RFQ with strict production fail-closed semantics.
 * If in production and Supabase is not configured or fails, throws an error.
 */
export async function persistRFQ(
  rfqData: Omit<StoredRFQ, 'id' | 'submittedAt' | 'status'> & { id?: string }
): Promise<StoredRFQ> {
  const inProd = isProductionEnvironment();
  const configured = isSupabaseConfigured();

  if (inProd && !configured) {
    throw new Error(
      'STORAGE_UNCONFIGURED: Production persistent storage is not configured (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY missing). Submission rejected to protect lead integrity.'
    );
  }

  if (configured) {
    return await supabaseInsertRFQ(rfqData);
  }

  // Non-production test/development mock fallback
  return addRFQ(rfqData);
}

/**
 * Retrieves all RFQs.
 * In production, queries Supabase. In dev/test, falls back to memory/file store.
 */
export async function retrieveAllRFQs(): Promise<StoredRFQ[]> {
  const inProd = isProductionEnvironment();
  const configured = isSupabaseConfigured();

  if (inProd && !configured) {
    throw new Error('STORAGE_UNCONFIGURED: Production database is not configured.');
  }

  if (configured) {
    return await supabaseFetchAllRFQs();
  }

  return getAllRFQs();
}

/**
 * Persists an admin update. In production this writes to Supabase; the local
 * memory/`tmpdir` store is used only outside production.
 */
export async function persistRFQUpdate(
  id: string,
  updates: RFQUpdateFields
): Promise<StoredRFQ | null> {
  const inProd = isProductionEnvironment();
  const configured = isSupabaseConfigured();

  if (inProd && !configured) {
    throw new Error('STORAGE_UNCONFIGURED: Production database is not configured.');
  }

  if (configured) {
    return supabasePatchRFQ(id, updates);
  }

  return updateRFQStatus(id, updates);
}

/**
 * Option A Personal-Data Erasure for the primary RFQ record:
 * Anonymises all personal information (names, emails, phones, specifications, attachments)
 * and stamps persistent erasure markers.
 * Safe to retry; idempotent; cannot restore erased personal data.
 */
export async function persistRFQErasure(
  id: string,
  reasonCode: string,
  erasedAt?: string
): Promise<StoredRFQ | null> {
  const timestamp = erasedAt || new Date().toISOString();
  const erasureFields: RFQUpdateFields = {
    fullName: '[Redacted Individual]',
    companyName: '[Redacted Company]',
    email: 'redacted@privacy.internal',
    phone: null,
    specifications: '[Redacted on customer erasure request]',
    isErased: true,
    erasedAt: timestamp,
    erasureStatus: 'pending_cleanup',
    erasureReason: reasonCode,
    internalNotes: [],
  };

  const inProd = isProductionEnvironment();
  const configured = isSupabaseConfigured();

  if (inProd && !configured) {
    throw new Error('STORAGE_UNCONFIGURED: Production database is not configured.');
  }

  if (configured) {
    const rfqs = await retrieveAllRFQs();
    const existing = rfqs.find((r) => r.id === id);
    if (!existing) return null;
    const preservedErasedAt =
      existing.isErased && existing.erasedAt ? existing.erasedAt : timestamp;
    return supabasePatchRFQ(id, {
      ...erasureFields,
      erasedAt: preservedErasedAt,
    });
  }

  loadFromFile();
  const index = memoryStore.findIndex((r) => r.id === id);
  if (index === -1) return null;
  const existing = memoryStore[index];
  const preservedErasedAt = existing.isErased && existing.erasedAt ? existing.erasedAt : timestamp;
  memoryStore[index] = {
    ...existing,
    ...erasureFields,
    phone: undefined,
    erasedAt: preservedErasedAt,
    attachments: [],
    internalNotes: [],
  };
  delete (memoryStore[index] as any).phone;
  saveToFile();

  return memoryStore[index];
}

/**
 * Persists an admin delete. In production this deletes from Supabase.
 */
export async function persistRFQDelete(id: string): Promise<boolean> {
  const inProd = isProductionEnvironment();
  const configured = isSupabaseConfigured();

  if (inProd && !configured) {
    throw new Error('STORAGE_UNCONFIGURED: Production database is not configured.');
  }

  if (configured) {
    return supabaseDeleteRFQ(id);
  }

  return deleteRFQ(id);
}

export function getAllRFQs(): StoredRFQ[] {
  loadFromFile();
  return memoryStore.map((r) => (r.isErased ? { ...r, attachments: [] } : r));
}

export function getRFQById(id: string): StoredRFQ | undefined {
  loadFromFile();
  const rfq = memoryStore.find((r) => r.id === id);
  if (!rfq) return undefined;
  if (rfq.isErased) {
    return { ...rfq, attachments: [] };
  }
  return rfq;
}

export function addRFQ(
  rfqData: Omit<StoredRFQ, 'id' | 'submittedAt' | 'status'> & { id?: string }
): StoredRFQ {
  loadFromFile();
  const id =
    rfqData.id || `RFQ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const record: StoredRFQ = {
    ...rfqData,
    id,
    submittedAt: new Date().toISOString(),
    status: 'New',
    internalNotes: [],
  };

  if (Array.isArray(record.attachments)) {
    record.attachments.forEach((att) => {
      if (att.id) {
        const found = attachmentStore.find((a) => a.id === att.id);
        if (found) {
          found.rfqId = id;
        } else if (!att.storagePath || isValidAttachmentStoragePath(att.storagePath)) {
          attachmentStore.push({
            id: att.id,
            rfqId: id,
            name: att.name || 'attachment',
            type: att.type === 'video' ? 'video' : 'image',
            mimeType: att.mimeType || (att.type === 'video' ? 'video/mp4' : 'image/jpeg'),
            sizeBytes: typeof att.sizeBytes === 'number' ? att.sizeBytes : 1024,
            sizeFormatted: att.sizeFormatted || formatBytes(typeof att.sizeBytes === 'number' ? att.sizeBytes : 1024),
            storagePath: att.storagePath,
            createdAt: new Date().toISOString(),
          });
        }
      }
    });
    saveAttachmentsToFile();
  }

  memoryStore = [record, ...memoryStore];
  saveToFile();
  return record;
}

export function updateRFQStatus(
  id: string,
  updates: RFQUpdateFields
): StoredRFQ | null {
  loadFromFile();
  const index = memoryStore.findIndex((r) => r.id === id);
  if (index === -1) return null;

  memoryStore[index] = {
    ...memoryStore[index],
    ...updates,
  };
  saveToFile();
  return memoryStore[index];
}

export function deleteRFQ(id: string): boolean {
  loadFromFile();
  const initialLen = memoryStore.length;
  memoryStore = memoryStore.filter((r) => r.id !== id);
  if (memoryStore.length !== initialLen) {
    saveToFile();
    return true;
  }
  return false;
}

export function addAttachment(
  data: Omit<StoredAttachment, 'id' | 'createdAt'> & { id?: string }
): StoredAttachment {
  loadFromFile();
  const id = data.id || `att-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const record: StoredAttachment = {
    ...data,
    id,
    createdAt: new Date().toISOString(),
  };

  attachmentStore.push(record);
  saveAttachmentsToFile();
  return record;
}

export interface AttachmentCleanupResult {
  removedCount: number;
  storageObjectsRemoved: number;
  failures: string[];
}

export interface EraseAttachmentsOptions {
  /**
   * Optional per-attachment heartbeat callback invoked before deleting each
   * attachment's Storage object / metadata. Returning false aborts remaining
   * deletions immediately (stale-worker fence).
   */
  onBeforeAttachmentDelete?: (storagePath: string, index: number, total: number) => Promise<boolean>;
  /**
   * Optional wall-clock deadline (epoch ms). If reached inside the attachment
   * deletion loop, stops starting further deletions and records a failure.
   */
  deadlineMs?: number;
}

let _testAttachmentFailureHook: (() => string | null) | null = null;
export function __setTestAttachmentFailureHook(hook: (() => string | null) | null): void {
  _testAttachmentFailureHook = hook;
}

/**
 * Erases all attachments associated with an RFQ from memory store,
 * temporary persistence file, relational rfq_attachments table, and Supabase Storage.
 * Safe to retry; idempotent; safe against missing objects; supports per-attachment
 * lease renewal heartbeats and wall-clock deadline enforcement.
 */
export async function eraseRFQAttachments(
  rfqId: string,
  options?: EraseAttachmentsOptions
): Promise<AttachmentCleanupResult> {
  const result: AttachmentCleanupResult = {
    removedCount: 0,
    storageObjectsRemoved: 0,
    failures: [],
  };

  if (_testAttachmentFailureHook) {
    const forcedErr = _testAttachmentFailureHook();
    if (forcedErr) {
      result.failures.push(forcedErr);
      return result;
    }
  }

  loadFromFile();
  const toDelete = attachmentStore.filter((a) => a.rfqId === rfqId);
  if (toDelete.length > 0 && !isSupabaseConfigured()) {
    const removedIds = new Set<string>();
    for (let i = 0; i < toDelete.length; i++) {
      const att = toDelete[i];
      if (options?.deadlineMs !== undefined && Date.now() >= options.deadlineMs) {
        result.failures.push('Execution deadline reached during attachment cleanup');
        break;
      }
      if (options?.onBeforeAttachmentDelete) {
        const leaseOk = await options.onBeforeAttachmentDelete(
          att.storagePath || att.id,
          i,
          toDelete.length
        );
        if (!leaseOk) {
          result.failures.push('Lease renewal failed or superseded during attachment cleanup');
          break;
        }
      }
      removedIds.add(att.id);
      result.removedCount += 1;
    }
    if (removedIds.size > 0) {
      attachmentStore = attachmentStore.filter((a) => !removedIds.has(a.id));
      saveAttachmentsToFile();
    }
  } else if (toDelete.length > 0) {
    // Also clean any local mirror entries when Supabase is configured
    attachmentStore = attachmentStore.filter((a) => a.rfqId !== rfqId);
    result.removedCount += toDelete.length;
    saveAttachmentsToFile();
  }

  if (isSupabaseConfigured()) {
    const url = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    try {
      const rfqRes = await fetch(
        `${url}/rest/v1/rfqs?reference_id=eq.${encodeURIComponent(rfqId)}&select=id`,
        { headers: getSupabaseHeaders() }
      );
      if (!rfqRes.ok) {
        result.failures.push(`RFQ lookup returned HTTP ${rfqRes.status}`);
        return result;
      }

      const rfqRows = await rfqRes.json();
      const dbRfqId = rfqRows[0]?.id;
      if (!dbRfqId) {
        result.failures.push(`RFQ '${rfqId}' not found in Supabase (missing internal rfq_id)`);
        return result;
      }

      const attRes = await fetch(
        `${url}/rest/v1/rfq_attachments?rfq_id=eq.${encodeURIComponent(dbRfqId)}&select=id,storage_path`,
        { headers: getSupabaseHeaders() }
      );
      if (!attRes.ok) {
        result.failures.push(`Attachment listing returned HTTP ${attRes.status}`);
        return result;
      }

      const attRows: Array<{ id?: string; storage_path?: string }> = (await attRes.json()) || [];

      for (let i = 0; i < attRows.length; i++) {
        const attRow = attRows[i];
        const storagePath = attRow.storage_path || '';

        if (options?.deadlineMs !== undefined && Date.now() >= options.deadlineMs) {
          result.failures.push('Execution deadline reached during attachment cleanup');
          break;
        }

        if (options?.onBeforeAttachmentDelete) {
          const leaseOk = await options.onBeforeAttachmentDelete(
            storagePath || String(attRow.id || i),
            i,
            attRows.length
          );
          if (!leaseOk) {
            result.failures.push('Lease renewal failed or superseded during attachment cleanup');
            break;
          }
        }

        let storageDeleteSuccessful = false;
        if (storagePath && serviceKey) {
          try {
            const storageRes = await fetch(
              `${url}/storage/v1/object/rfq-attachments`,
              {
                method: 'DELETE',
                headers: {
                  apikey: serviceKey,
                  Authorization: `Bearer ${serviceKey}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ prefixes: [storagePath] }),
              }
            );
            if (storageRes.ok) {
              result.storageObjectsRemoved += 1;
              storageDeleteSuccessful = true;
            } else if (storageRes.status === 404) {
              const rawBody = await storageRes.text().catch(() => '');
              const contentType = (storageRes.headers?.get ? storageRes.headers.get('content-type') || '' : '').toLowerCase();
              const trimmed = rawBody.trim();

              // EXHAUSTIVE STRICT CLASSIFICATION (Prompt 55 P1-1):
              // 1. Empty body -> fail
              // 2. HTML / proxy error -> fail
              // 3. Non-JSON / invalid JSON -> fail
              // 4. JSON null, primitive, or array -> fail
              // 5. Valid JSON object -> succeed ONLY if message or error explicitly equals
              //    'Object not found' or 'NoSuchKey' (case-insensitive). Generic {"statusCode":404,"error":"Not Found"}
              //    proxy/route 404s MUST fail closed and preserve metadata rows.
              if (!trimmed) {
                result.failures.push('Storage deletion returned empty HTTP 404 body');
              } else if (contentType.includes('text/html') || trimmed.startsWith('<')) {
                result.failures.push(
                  `Storage deletion returned HTML HTTP 404 (infrastructure/proxy error): ${rawBody.slice(0, 120)}`
                );
              } else {
                let parsed: any;
                let parseError = false;
                try {
                  parsed = JSON.parse(rawBody);
                } catch {
                  parseError = true;
                }

                if (parseError) {
                  result.failures.push(
                    `Storage deletion returned non-JSON HTTP 404 (infrastructure/proxy error): ${rawBody.slice(0, 120)}`
                  );
                } else if (parsed === null) {
                  result.failures.push('Storage deletion returned JSON null HTTP 404 body');
                } else if (typeof parsed !== 'object' || Array.isArray(parsed)) {
                  result.failures.push(
                    `Storage deletion returned primitive/array JSON HTTP 404 body (${typeof parsed}): ${rawBody.slice(0, 120)}`
                  );
                } else {
                  const msgLower = String(parsed.message || '').trim().toLowerCase();
                  const errLower = String(parsed.error || '').trim().toLowerCase();
                  const isGenuineAbsent =
                    msgLower === 'object not found' ||
                    msgLower === 'nosuchkey' ||
                    errLower === 'object not found' ||
                    errLower === 'nosuchkey';

                  if (isGenuineAbsent) {
                    storageDeleteSuccessful = true;
                  } else {
                    result.failures.push(
                      `Storage deletion returned unrecognised JSON 404 payload: ${JSON.stringify(parsed)}`
                    );
                  }
                }
              }
            } else {
              result.failures.push(`Storage deletion returned HTTP ${storageRes.status}`);
            }
          } catch (storageErr: any) {
            result.failures.push(`Storage deletion failed: ${storageErr?.message || storageErr}`);
          }
        } else if (storagePath && !serviceKey) {
          result.failures.push('Missing SUPABASE_SERVICE_ROLE_KEY for Storage deletion');
        } else {
          storageDeleteSuccessful = true;
        }

        // CRITICAL: Only delete this attachment's database row IF storage deletion succeeded
        // or confirmed exact object absence. Otherwise preserve the row for retry.
        if (storageDeleteSuccessful) {
          const rowFilter = attRow.id
            ? `rfq_id=eq.${encodeURIComponent(dbRfqId)}&id=eq.${encodeURIComponent(attRow.id)}`
            : `rfq_id=eq.${encodeURIComponent(dbRfqId)}`;
          const delRes = await fetch(
            `${url}/rest/v1/rfq_attachments?${rowFilter}`,
            {
              method: 'DELETE',
              headers: getSupabaseHeaders(),
            }
          );
          if (delRes.ok) {
            result.removedCount += 1;
          } else {
            result.failures.push(`Attachment record deletion returned HTTP ${delRes.status}`);
          }
        }
      }
    } catch (err: any) {
      result.failures.push(`Supabase attachment cleanup error: ${err?.message || err}`);
    }
  }

  return result;
}

export function getAttachmentById(
  id: string
): (StoredAttachment & { isParentErased?: boolean; isOrphan?: boolean }) | undefined {
  loadFromFile();
  const att = attachmentStore.find((a) => a.id === id);
  if (!att) return undefined;
  if (!att.rfqId) {
    return { ...att, isOrphan: true };
  }
  const rfq = memoryStore.find((r) => r.id === att.rfqId);
  if (!rfq) {
    return { ...att, isOrphan: true };
  }
  if (rfq.isErased) {
    return { ...att, isParentErased: true };
  }
  return att;
}

export async function retrieveAttachmentById(
  id: string
): Promise<(StoredAttachment & { isParentErased?: boolean; isOrphan?: boolean }) | undefined> {
  if (isSupabaseConfigured()) {
    const url = process.env.SUPABASE_URL;
    let res: Response;
    try {
      res = await fetch(
        `${url}/rest/v1/rfq_attachments?id=eq.${encodeURIComponent(id)}&select=*,rfqs(reference_id,is_erased)`,
        { headers: getSupabaseHeaders() }
      );
    } catch (err: any) {
      console.warn('[Supabase Store] Failed to query rfq_attachments:', err);
      throw new Error(`STORAGE_UNAVAILABLE: Database connection failed: ${err?.message || err}`);
    }

    if (!res.ok) {
      console.warn(`[Supabase Store] Query rfq_attachments returned HTTP ${res.status}`);
      throw new Error(`STORAGE_UNAVAILABLE: Database returned HTTP ${res.status}`);
    }

    const rows = await res.json();
    const row = Array.isArray(rows) ? rows[0] : rows;
    if (!row) return undefined;
    const hasParent = Boolean(row.rfqs && row.rfqs.reference_id);
    const parentErased = Boolean(row.rfqs?.is_erased);
    return {
      id: row.id,
      rfqId: row.rfqs?.reference_id,
      name: row.file_name,
      type: row.file_type,
      mimeType: row.mime_type,
      sizeBytes: Number(row.file_size_bytes),
      sizeFormatted: formatBytes(Number(row.file_size_bytes)),
      storagePath: row.storage_path,
      createdAt: row.created_at || new Date().toISOString(),
      isParentErased: parentErased,
      isOrphan: !hasParent,
    };
  }

  return getAttachmentById(id);
}

export function getAttachmentsByRfq(rfqId: string): StoredAttachment[] {
  loadFromFile();
  const parent = memoryStore.find((r) => r.id === rfqId);
  if (parent?.isErased) return [];
  return attachmentStore.filter((a) => a.rfqId === rfqId);
}

/**
 * Atomically claims an RFQ in 'pending_cleanup' status for cleanup by a specific worker.
 * Uses atomic conditional update in Supabase / memory store.
 * Returns the claimed StoredRFQ, or null if already claimed or not pending.
 */
export async function claimRFQForCleanup(
  rfqReference: string,
  workerId: string,
  leaseMs: number = 300000 // 5 minutes default lease
): Promise<StoredRFQ | null> {
  const now = new Date();
  const leaseExpiryThreshold = new Date(now.getTime() - leaseMs).toISOString();
  const nowIso = now.toISOString();

  if (isSupabaseConfigured()) {
    const url = process.env.SUPABASE_URL;
    if (!url) throw new Error('Missing SUPABASE_URL');

    // PostgREST conditional patch:
    // reference_id=eq.<ref> AND is_erased=eq.true AND erasure_status=eq.pending_cleanup
    // AND or=(cleanup_claimed_at.is.null,cleanup_claimed_at.lt.<leaseExpiryThreshold>,cleanup_owner.eq.<workerId>)
    const filter = `reference_id=eq.${encodeURIComponent(rfqReference)}&is_erased=eq.true&erasure_status=eq.pending_cleanup&or=(cleanup_claimed_at.is.null,cleanup_claimed_at.lt.${encodeURIComponent(leaseExpiryThreshold)},cleanup_owner.eq.${encodeURIComponent(workerId)})&select=*,rfq_attachments(*)`;

    const res = await fetch(`${url}/rest/v1/rfqs?${filter}`, {
      method: 'PATCH',
      headers: getSupabaseHeaders(),
      body: JSON.stringify({
        cleanup_claimed_at: nowIso,
        cleanup_owner: workerId,
        updated_at: nowIso,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => 'Unknown PostgREST error');
      console.error(`[Supabase Store] claimRFQForCleanup failed HTTP ${res.status}: ${errText}`);
      throw new Error(`STORAGE_ERROR: Failed to claim RFQ for cleanup (status ${res.status})`);
    }

    const rows = await res.json();
    const row = Array.isArray(rows) ? rows[0] : rows;
    return row ? mapRFQRow(row) : null;
  }

  loadFromFile();
  const index = memoryStore.findIndex((r) => r.id === rfqReference);
  if (index === -1) return null;
  const rfq = memoryStore[index];

  if (!rfq.isErased || rfq.erasureStatus !== 'pending_cleanup') {
    return null;
  }

  const isClaimedByOther =
    rfq.cleanupClaimedAt &&
    rfq.cleanupOwner &&
    rfq.cleanupOwner !== workerId &&
    new Date(rfq.cleanupClaimedAt).getTime() + leaseMs > now.getTime();

  if (isClaimedByOther) {
    return null;
  }

  memoryStore[index] = {
    ...rfq,
    cleanupClaimedAt: nowIso,
    cleanupOwner: workerId,
  };
  saveToFile();
  return memoryStore[index];
}

/**
 * Atomically renews an active, unexpired cleanup lease for a specific worker.
 * Fails (returns null) if the lease has expired or is owned by another worker.
 */
export async function renewRFQClaim(
  rfqReference: string,
  workerId: string,
  leaseMs: number = 300000 // 5 minutes default lease
): Promise<StoredRFQ | null> {
  const now = new Date();
  const leaseExpiryThreshold = new Date(now.getTime() - leaseMs).toISOString();
  const nowIso = now.toISOString();

  if (isSupabaseConfigured()) {
    const url = process.env.SUPABASE_URL;
    if (!url) throw new Error('Missing SUPABASE_URL');

    // PostgREST conditional patch:
    // Must be pending_cleanup, owned by workerId, and lease MUST NOT have expired (cleanup_claimed_at > leaseExpiryThreshold)
    const filter = `reference_id=eq.${encodeURIComponent(rfqReference)}&is_erased=eq.true&erasure_status=eq.pending_cleanup&cleanup_owner=eq.${encodeURIComponent(workerId)}&cleanup_claimed_at=gt.${encodeURIComponent(leaseExpiryThreshold)}&select=*,rfq_attachments(*)`;

    const res = await fetch(`${url}/rest/v1/rfqs?${filter}`, {
      method: 'PATCH',
      headers: getSupabaseHeaders(),
      body: JSON.stringify({
        cleanup_claimed_at: nowIso,
        updated_at: nowIso,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => 'Unknown PostgREST error');
      console.error(`[Supabase Store] renewRFQClaim failed HTTP ${res.status}: ${errText}`);
      throw new Error(`STORAGE_ERROR: Failed to renew RFQ cleanup lease (status ${res.status})`);
    }

    const rows = await res.json();
    const row = Array.isArray(rows) ? rows[0] : rows;
    return row ? mapRFQRow(row) : null;
  }

  loadFromFile();
  const index = memoryStore.findIndex((r) => r.id === rfqReference);
  if (index === -1) return null;
  const rfq = memoryStore[index];

  if (!rfq.isErased || rfq.erasureStatus !== 'pending_cleanup') {
    return null;
  }

  // Renewal requires matching owner AND an unexpired lease
  if (rfq.cleanupOwner !== workerId) {
    return null;
  }

  if (
    !rfq.cleanupClaimedAt ||
    new Date(rfq.cleanupClaimedAt).getTime() + leaseMs <= now.getTime()
  ) {
    // Lease expired! Cannot renew.
    return null;
  }

  memoryStore[index] = {
    ...rfq,
    cleanupClaimedAt: nowIso,
  };
  saveToFile();
  return memoryStore[index];
}

/**
 * Releases a cleanup claim without completing it (e.g. on partial error).
 */
export async function releaseRFQClaim(
  rfqReference: string,
  workerId: string
): Promise<boolean> {
  const nowIso = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const url = process.env.SUPABASE_URL;
    if (!url) throw new Error('Missing SUPABASE_URL');

    const filter = `reference_id=eq.${encodeURIComponent(rfqReference)}&is_erased=eq.true&erasure_status=eq.pending_cleanup&cleanup_owner=eq.${encodeURIComponent(workerId)}&select=reference_id`;
    const res = await fetch(`${url}/rest/v1/rfqs?${filter}`, {
      method: 'PATCH',
      headers: getSupabaseHeaders(),
      body: JSON.stringify({
        cleanup_claimed_at: null,
        cleanup_owner: null,
        updated_at: nowIso,
      }),
    });
    if (!res.ok) {
      return false;
    }
    const rows = await res.json();
    return Array.isArray(rows) ? rows.length > 0 : Boolean(rows);
  }

  loadFromFile();
  const index = memoryStore.findIndex((r) => r.id === rfqReference);
  if (index === -1) return false;
  const rfq = memoryStore[index];
  if (rfq.isErased && rfq.erasureStatus === 'pending_cleanup' && rfq.cleanupOwner === workerId) {
    memoryStore[index] = {
      ...rfq,
      cleanupClaimedAt: null,
      cleanupOwner: null,
    };
    saveToFile();
    return true;
  }
  return false;
}

/**
 * Atomically marks cleanup 'complete' and releases the claim.
 * Fails if the worker's claim was superseded/expired.
 */
export async function completeRFQClaim(
  rfqReference: string,
  workerId: string
): Promise<StoredRFQ | null> {
  const nowIso = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const url = process.env.SUPABASE_URL;
    if (!url) throw new Error('Missing SUPABASE_URL');

    const filter = `reference_id=eq.${encodeURIComponent(rfqReference)}&is_erased=eq.true&erasure_status=eq.pending_cleanup&cleanup_owner=eq.${encodeURIComponent(workerId)}&select=*,rfq_attachments(*)`;
    const res = await fetch(`${url}/rest/v1/rfqs?${filter}`, {
      method: 'PATCH',
      headers: getSupabaseHeaders(),
      body: JSON.stringify({
        erasure_status: 'complete',
        cleanup_claimed_at: null,
        cleanup_owner: null,
        updated_at: nowIso,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => 'Unknown error');
      throw new Error(`STORAGE_ERROR: Failed to complete RFQ claim: ${errText}`);
    }

    const rows = await res.json();
    const row = Array.isArray(rows) ? rows[0] : rows;
    return row ? mapRFQRow(row) : null;
  }

  loadFromFile();
  const index = memoryStore.findIndex((r) => r.id === rfqReference);
  if (index === -1) return null;
  const rfq = memoryStore[index];
  if (rfq.isErased && rfq.erasureStatus === 'pending_cleanup' && rfq.cleanupOwner === workerId) {
    memoryStore[index] = {
      ...rfq,
      erasureStatus: 'complete',
      cleanupClaimedAt: null,
      cleanupOwner: null,
    };
    saveToFile();
    return memoryStore[index];
  }
  return null;
}

/**
 * Resets stores to seed baseline (useful for testing)
 */
export function resetStore(): void {
  memoryStore = [...SEED_RFQS];
  attachmentStore = [];
  resetUploadRateLimit();
  saveToFile();
  saveAttachmentsToFile();
}
