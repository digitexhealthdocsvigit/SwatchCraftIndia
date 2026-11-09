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
  return (rows || []).map((row: any) => ({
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
    attachments: (row.rfq_attachments || []).map((att: any) => ({
      id: att.id,
      name: att.file_name,
      type: att.file_type,
      mimeType: att.mime_type,
      sizeBytes: Number(att.file_size_bytes),
      sizeFormatted: formatBytes(Number(att.file_size_bytes)),
      storagePath: att.storage_path,
    })),
  }));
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

export function getAllRFQs(): StoredRFQ[] {
  loadFromFile();
  return memoryStore;
}

export function getRFQById(id: string): StoredRFQ | undefined {
  loadFromFile();
  return memoryStore.find((r) => r.id === id);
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
  updates: Partial<
    Pick<StoredRFQ, 'status' | 'internalNotes' | 'estimatedValueUsd' | 'partnerAssigned'>
  >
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

export function getAttachmentById(id: string): StoredAttachment | undefined {
  loadFromFile();
  return attachmentStore.find((a) => a.id === id);
}

export function getAttachmentsByRfq(rfqId: string): StoredAttachment[] {
  loadFromFile();
  return attachmentStore.filter((a) => a.rfqId === rfqId);
}

/**
 * Resets stores to seed baseline (useful for testing)
 */
export function resetStore(): void {
  memoryStore = [...SEED_RFQS];
  attachmentStore = [];
  saveToFile();
  saveAttachmentsToFile();
}
