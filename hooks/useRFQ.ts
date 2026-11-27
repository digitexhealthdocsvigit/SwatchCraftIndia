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
            const resolvedMime =
              att.mimeType ||
              att.file.type ||
              (att.type === 'video' ? 'video/mp4' : 'image/jpeg');
            const resolvedSize =
              typeof att.sizeBytes === 'number' && att.sizeBytes > 0
                ? att.sizeBytes
                : att.file.size;

            try {
              // Step 2a (P0-3): Request a short-lived signed direct-to-storage upload target
              // so files >3.3 MB up to 25 MB upload directly to object storage without hitting
              // Vercel's 4.5 MB serverless function payload limit.
              let usedDirectUpload = false;
              try {
                const presignRes = await fetch('/api/rfq/upload-url', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    fileName: att.name,
                    mimeType: resolvedMime,
                    fileSize: resolvedSize,
                    fileCount: data.attachments.length,
                  }),
                });

                if (presignRes.ok) {
                  const presignJson = await presignRes.json();
                  if (presignJson?.mode === 'signed' && presignJson?.uploadUrl) {
                    const putRes = await fetch(presignJson.uploadUrl, {
                      method: presignJson.method || 'PUT',
                      headers: {
                        'Content-Type': resolvedMime,
                        ...(presignJson.token ? { 'x-upsert': 'false' } : {}),
                      },
                      body: att.file,
                    });

                    if (!putRes.ok) {
                      setError(
                        `Attachment "${att.name}" could not be uploaded to storage (HTTP ${putRes.status}). Please remove it or contact our export desk on WhatsApp at +91 90049 62871.`
                      );
                      return null;
                    }

                    if (presignJson.attachment) {
                      processedAttachments.push(presignJson.attachment);
                      usedDirectUpload = true;
                    }
                  }
                } else if (
                  presignRes.status === 400 ||
                  presignRes.status === 429 ||
                  presignRes.status === 503
                ) {
                  const errJson = await presignRes.json().catch(() => ({}));
                  setError(
                    (typeof errJson?.error === 'string' && errJson.error
                      ? `Attachment "${att.name}" could not be uploaded: ${errJson.error}`
                      : `Attachment "${att.name}" could not be uploaded.`) +
                      ' Please remove it or contact our export desk on WhatsApp at +91 90049 62871.'
                  );
                  return null;
                }
              } catch {
                // Fall through to legacy /api/rfq/upload if /api/rfq/upload-url is unreachable in local/offline test harnesses
              }

              if (usedDirectUpload) {
                continue;
              }

              // Step 2b: Local/fallback Base64 upload when Supabase signed storage is unconfigured
              const base64Data = await fileToBase64(att.file);
              const uploadRes = await fetch('/api/rfq/upload', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  fileName: att.name,
                  mimeType: resolvedMime,
                  dataBase64: base64Data,
                }),
              });

              if (uploadRes.ok) {
                const uploadJson = await uploadRes.json();
                if (uploadJson.attachment) {
                  processedAttachments.push(uploadJson.attachment);
                  continue;
                }
              }
              // Fail closed: never submit an inquiry that claims files were received when they were not.
              const errJson = await uploadRes.json().catch(() => ({}));
              setError(
                (typeof errJson?.error === 'string' && errJson.error
                  ? `Attachment "${att.name}" could not be uploaded: ${errJson.error}`
                  : `Attachment "${att.name}" could not be uploaded.`) +
                  ' Please remove it or contact our export desk on WhatsApp at +91 90049 62871.'
              );
              return null;
            } catch {
              setError(
                `Attachment "${att.name}" could not be uploaded due to a network error. Please retry, or contact our export desk on WhatsApp at +91 90049 62871.`
              );
              return null;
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

      // 4. Track conversion only after the server has durably recorded the RFQ
      if (typeof (window as any).gtag === 'function') {
        (window as any).gtag('event', 'generate_lead', {
          event_category: 'Engagement',
          event_label: data.productType,
          export_market: data.exportMarket || 'International',
        });
      }

      const finalId: string = serverRecord.id;
      setSubmittedRfqId(finalId);
      setSuccess(true);
      return {
        ...data,
        id: finalId,
        attachments: processedAttachments,
        submittedAt: serverRecord.submittedAt || new Date().toISOString(),
        status: 'New',
      } as StoredRFQRecord;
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
