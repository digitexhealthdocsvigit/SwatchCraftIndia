/**
 * Server-Side Notification Service
 * Dispatches transactional notifications for new RFQs and lead captures.
 * Supports Resend API when configured, with mock/logging fallback.
 * Strictly decoupled from RFQ persistence: notification failures never abort or fail the RFQ.
 */

export interface NotificationResult {
  success: boolean;
  channel: 'email' | 'mock';
  recipient: string;
  messageId?: string;
  error?: string;
}

export interface RfqNotificationData {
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
  attachments?: Array<{ name: string; type: string; sizeFormatted: string }>;
  submittedAt: string;
}

const DEFAULT_ADMIN_EMAIL = 'digitex.studio@gmail.com';

export async function sendRfqNotification(rfq: RfqNotificationData): Promise<NotificationResult> {
  const recipient = process.env.ADMIN_NOTIFICATION_EMAIL || DEFAULT_ADMIN_EMAIL;
  const resendApiKey = process.env.RESEND_API_KEY;

  const subject = `[SamplingHub RFQ ${rfq.id}] ${rfq.companyName || rfq.fullName} — ${rfq.productType} (${rfq.quantity})`;

  const attachmentCount = rfq.attachments?.length || 0;
  const attachmentSummary =
    attachmentCount > 0
      ? rfq.attachments!.map((a) => `${a.name} (${a.type}, ${a.sizeFormatted})`).join(', ')
      : 'None attached';

  const plainText = [
    `New B2B RFQ Inquiry Received — SamplingHub Export Engine`,
    `=======================================================`,
    `Reference ID : ${rfq.id}`,
    `Timestamp    : ${rfq.submittedAt}`,
    `Source       : ${rfq.source || 'Website RFQ Form'}`,
    `-------------------------------------------------------`,
    `Contact Name : ${rfq.fullName}`,
    `Company      : ${rfq.companyName || 'Not specified'}`,
    `Email        : ${rfq.email}`,
    `Phone/WA     : ${rfq.phone || 'Not provided'}`,
    `-------------------------------------------------------`,
    `Product Line : ${rfq.productType}`,
    `Quantity     : ${rfq.quantity}`,
    `Export Market: ${rfq.exportMarket || 'International Export'}`,
    `Specifications:`,
    rfq.specifications || 'Standard export specifications requested.',
    `-------------------------------------------------------`,
    `Media Files Attached (${attachmentCount}): ${attachmentSummary}`,
    `Registered Factory Address: Thane Bhiwandi, PIN: 421302, Maharashtra, India`,
  ].join('\n');

  // If Resend API Key is available, dispatch live transactional email
  if (resendApiKey) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'SamplingHub RFQs <notifications@samplinghub.world>',
          to: [recipient],
          subject,
          text: plainText,
        }),
      });

      if (response.ok) {
        const json = await response.json().catch(() => ({}));
        return {
          success: true,
          channel: 'email',
          recipient,
          messageId: json.id || `resend-${Date.now()}`,
        };
      } else {
        const errorText = await response.text().catch(() => 'Unknown Resend error');
        return {
          success: false,
          channel: 'email',
          recipient,
          error: `Resend API returned HTTP ${response.status}: ${errorText}`,
        };
      }
    } catch (err: any) {
      return {
        success: false,
        channel: 'email',
        recipient,
        error: `Network error dispatching email: ${err?.message || String(err)}`,
      };
    }
  }

  // Fallback: Safe mock logging mode when no live Resend key is configured
  // This allows full local development and automated testing without real network credentials
  return {
    success: true,
    channel: 'mock',
    recipient,
    messageId: `mock-msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  };
}
