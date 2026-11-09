import { useState } from 'react';

export interface RFQAttachmentData {
  id?: string;
  name: string;
  type: string;
  mimeType?: string;
  sizeBytes?: number;
  sizeFormatted: string;
  storagePath?: string;
  file?: File | Blob;
}

export interface RFQData {
  fullName: string;
  companyName: string;
  email: string;
  phone?: string;
  productType: string;
  quantity: string;
  exportMarket?: string;
  specifications?: string;
  source?: string;
  attachments?: RFQAttachmentData[];
}

export interface StoredRFQRecord extends RFQData {
  id: string;
  submittedAt: string;
  status: 'New' | 'Contacted' | 'Quoted';
}

export const RFQ_STORAGE_KEY = 'samplinghub_rfq_submissions';

export const getStoredRFQs = (): StoredRFQRecord[] => {
  try {
    const raw = localStorage.getItem(RFQ_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const saveRFQLocally = (data: RFQData & { id?: string }): StoredRFQRecord => {
  const record: StoredRFQRecord = {
    ...data,
    id: data.id || `RFQ-${Math.floor(1000 + Math.random() * 9000)}`,
    submittedAt: new Date().toISOString(),
    status: 'New',
  };
  try {
    const existing = getStoredRFQs();
    localStorage.setItem(RFQ_STORAGE_KEY, JSON.stringify([record, ...existing].slice(0, 100)));
  } catch {
    // Ignore storage quota errors in private browsing
  }
  return record;
};

// Helper to convert File / Blob to Base64 for API upload
const fileToBase64 = (blob: Blob | File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result);
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(blob);
  });
};

export const useRFQ = () => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRfqId, setSubmittedRfqId] = useState<string | null>(null);

  const submitRFQ = async (data: RFQData): Promise<StoredRFQRecord | null> => {
    setLoading(true);
    setError(null);

    try {
      // 1. Track conversion in GA4
      if (typeof (window as any).gtag === 'function') {
        (window as any).gtag('event', 'generate_lead', {
          event_category: 'Engagement',
          event_label: data.productType,
          value: parseInt(data.quantity, 10) || 100,
          export_market: data.exportMarket || 'International',
        });
      }

      // 2. Upload binary attachments to /api/rfq/upload if files are present
      const processedAttachments: Array<{
        id: string;
        name: string;
        type: string;
        mimeType: string;
        sizeFormatted: string;
        sizeBytes?: number;
        storagePath?: string;
      }> = [];

      if (Array.isArray(data.attachments) && data.attachments.length > 0) {
        for (const att of data.attachments) {
          if (att.file) {
            try {
              const base64Data = await fileToBase64(att.file);
              const uploadRes = await fetch('/api/rfq/upload', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  fileName: att.name,
                  mimeType: att.file.type || (att.type === 'video' ? 'video/mp4' : 'image/jpeg'),
                  dataBase64: base64Data,
                }),
              });

              if (uploadRes.ok) {
                const uploadJson = await uploadRes.json();
                if (uploadJson.attachment) {
                  processedAttachments.push(uploadJson.attachment);
                  continue;
                }
              } else {
                const errJson = await uploadRes.json().catch(() => ({}));
                console.warn('[useRFQ] Media upload rejected by server:', errJson);
              }
            } catch (err) {
              console.warn('[useRFQ] Attachment upload network failure:', err);
            }
          }

          // Retain attachment metadata
          processedAttachments.push({
            id: att.id || `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: att.name,
            type: att.type,
            mimeType: att.mimeType || (att.type === 'video' ? 'video/mp4' : 'image/jpeg'),
            sizeFormatted: att.sizeFormatted,
            sizeBytes: att.sizeBytes,
            storagePath: att.storagePath,
          });
        }
      }

      // 3. Persist to serverless backend endpoint with strict fail-closed enforcement
      const payload = {
        fullName: data.fullName,
        companyName: data.companyName,
        email: data.email,
        phone: data.phone,
        productType: data.productType,
        quantity: data.quantity,
        exportMarket: data.exportMarket,
        specifications: data.specifications,
        source: data.source || 'Website RFQ Form',
        attachments: processedAttachments,
      };

      const apiRes = await fetch('/api/rfq/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!apiRes.ok) {
        const errorJson = await apiRes.json().catch(() => ({}));
        const failureMsg =
          errorJson.error ||
          'Submission service temporarily unavailable. Your inquiry could not be permanently recorded. Please contact our export desk via WhatsApp: +91 90049 62871';
        setError(failureMsg);
        return null; // FAIL-CLOSED: Refuse false success
      }

      const apiJson = await apiRes.json();
      if (!apiJson?.rfq?.id) {
        setError(
          'Inquiry confirmation failed. Please contact our export engineering desk directly via WhatsApp at +91 90049 62871.'
        );
        return null; // FAIL-CLOSED
      }

      const serverRecord = apiJson.rfq;

      // 4. Save local copy for offline cache only after genuine server confirmation
      const finalId = serverRecord.id;
      const localRecord = saveRFQLocally({
        ...data,
        id: finalId,
        attachments: processedAttachments,
      });

      setSubmittedRfqId(finalId);
      setSuccess(true);
      return localRecord;
    } catch (err: any) {
      setError(
        'Network error: Unable to reach the export submission service. Please contact our export desk directly on WhatsApp at +91 90049 62871 or email digitex.studio@gmail.com.'
      );
      return null;
    } finally {
      setLoading(false);
    }
  };

  const resetStatus = () => {
    setSuccess(false);
    setError(null);
    setSubmittedRfqId(null);
  };

  return { submitRFQ, loading, success, error, submittedRfqId, resetStatus };
};
