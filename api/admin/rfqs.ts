import type { IncomingMessage, ServerResponse } from 'node:http';
import { getSessionFromRequest, applyCors, isTrustedOrigin } from '../_lib/auth.js';
import { retrieveAllRFQs, persistRFQUpdate, persistRFQDelete } from '../_lib/store.js';
import { appendDealEvent, listLatestQualifications, isValidRfqReference } from '../_lib/events.js';

type PendingDealEvent = Parameters<typeof appendDealEvent>[0];

const ALLOWED_STATUSES = [
  'New',
  'Under Review',
  'Qualified',
  'Quotation Sent',
  'Won',
  'Lost',
] as const;

type AllowedStatus = (typeof ALLOWED_STATUSES)[number];

const MAX_DEAL_VALUE_USD = 1_000_000;
const MAX_PARTNER_LENGTH = 120;
const MAX_NOTE_LENGTH = 2000;

function isValidId(id: unknown): id is string {
  return isValidRfqReference(id);
}

/**
 * Records deal events without ever failing the caller: the CRM write has already
 * succeeded, so a logging outage must not surface as a failed admin action.
 */
async function logDealEvents(events: PendingDealEvent[]): Promise<number> {
  let logged = 0;
  for (const event of events) {
    try {
      await appendDealEvent(event);
      logged += 1;
    } catch (err: any) {
      console.warn('[admin/rfqs] Deal event not recorded:', err?.message || err);
    }
  }
  return logged;
}

interface RequestWithBody extends IncomingMessage {
  body?: any;
}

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
  applyCors(req, res, 'GET, PATCH, DELETE, OPTIONS', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  // CSRF defence-in-depth: reject cross-origin state-changing requests
  if (req.method !== 'GET' && !isTrustedOrigin(req)) {
    res.statusCode = 403;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Forbidden: untrusted origin' }));
    return;
  }

  // Auth verification
  const authResult = getSessionFromRequest(req);

  if (!authResult.valid) {
    res.statusCode = 401;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Unauthorized: Admin session required' }));
    return;
  }

  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'GET') {
    try {
      const rawRfqs = await retrieveAllRFQs();

      // Latest agent qualification per deal, derived from the append-only event log.
      const latestQualification = new Map<string, any>();
      try {
        const rawIds = rawRfqs.map((rfq) => rfq.id);
        const validIds = rawIds.filter((ref) => {
          const valid = isValidRfqReference(ref);
          if (!valid) {
            console.warn(`[GET /api/admin/rfqs] RFQ has non-conforming reference '${ref}'; qualification badge cannot be retrieved.`);
          }
          return valid;
        });

        const qualifications = await listLatestQualifications(validIds);
        const events = Array.from(qualifications.values());
        for (const event of events) {
          if (event.type !== 'deal.qualified') continue;
          if (latestQualification.has(event.rfqReference)) continue;
          latestQualification.set(event.rfqReference, {
            ...(event.metadata || {}),
            eventId: event.id,
            qualifiedBy: event.actor,
            qualifiedAt: event.metadata?.qualifiedAt || event.createdAt,
          });
        }
      } catch (err: any) {
        console.warn('[GET /api/admin/rfqs] Deal event log unavailable:', err?.message || err);
      }

      const rfqs = rawRfqs.map((rfq) => ({
        ...rfq,
        attachments: rfq.isErased
          ? []
          : Array.isArray(rfq.attachments)
            ? rfq.attachments.map((att) => ({
                ...att,
                downloadUrl: att.id
                  ? `/api/admin/attachments?id=${encodeURIComponent(att.id)}`
                  : undefined,
              }))
            : [],
        qualification: latestQualification.get(rfq.id),
      }));

      res.statusCode = 200;
      res.setHeader('Cache-Control', 'no-store');
      res.end(
        JSON.stringify({
          success: true,
          count: rfqs.length,
          rfqs,
        })
      );
      return;
    } catch (err: any) {
      console.error('[GET /api/admin/rfqs] Error retrieving RFQs:', err?.message || err);
      res.statusCode = 503;
      res.end(
        JSON.stringify({
          error: 'Storage unavailable or unconfigured',
          code: 'STORAGE_UNAVAILABLE',
        })
      );
      return;
    }
  }

  if (req.method === 'PATCH') {
    const payload = req.body || (await parseJsonBody(req));
    const { id, status, internalNote, estimatedValueUsd, partnerAssigned, legalHold } = payload;

    if (!isValidId(id)) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Invalid or missing rfq ID', code: 'VALIDATION_INVALID_ID' }));
      return;
    }

    if (status !== undefined) {
      if (typeof status !== 'string' || !ALLOWED_STATUSES.includes(status as AllowedStatus)) {
        res.statusCode = 400;
        res.end(
          JSON.stringify({
            error: 'Invalid status',
            code: 'VALIDATION_INVALID_STATUS',
            allowed: ALLOWED_STATUSES,
          })
        );
        return;
      }
    }

    if (estimatedValueUsd !== undefined) {
      if (
        typeof estimatedValueUsd !== 'number' ||
        !Number.isFinite(estimatedValueUsd) ||
        estimatedValueUsd < 0 ||
        estimatedValueUsd > MAX_DEAL_VALUE_USD
      ) {
        res.statusCode = 400;
        res.end(
          JSON.stringify({
            error: 'Invalid estimated value',
            code: 'VALIDATION_INVALID_VALUE',
          })
        );
        return;
      }
    }

    if (partnerAssigned !== undefined) {
      if (
        typeof partnerAssigned !== 'string' ||
        partnerAssigned.trim().length < 1 ||
        partnerAssigned.trim().length > MAX_PARTNER_LENGTH
      ) {
        res.statusCode = 400;
        res.end(
          JSON.stringify({
            error: 'Invalid partner assignment',
            code: 'VALIDATION_INVALID_PARTNER',
          })
        );
        return;
      }
    }

    if (internalNote !== undefined) {
      if (
        typeof internalNote !== 'string' ||
        internalNote.trim().length < 1 ||
        internalNote.trim().length > MAX_NOTE_LENGTH
      ) {
        res.statusCode = 400;
        res.end(
          JSON.stringify({
            error: 'Invalid internal note',
            code: 'VALIDATION_INVALID_NOTE',
          })
        );
        return;
      }
    }

    if (legalHold !== undefined) {
      if (typeof legalHold !== 'boolean') {
        res.statusCode = 400;
        res.end(
          JSON.stringify({
            error: 'Invalid legalHold flag (boolean required)',
            code: 'VALIDATION_INVALID_LEGAL_HOLD',
          })
        );
        return;
      }
    }

    let existing;
    try {
      const rfqs = await retrieveAllRFQs();
      existing = rfqs.find((r) => r.id === id);
    } catch (err: any) {
      console.error('[PATCH /api/admin/rfqs] RFQ lookup failed:', err?.message || err);
      res.statusCode = 503;
      res.end(JSON.stringify({ error: 'Deal storage is unavailable.', code: 'STORAGE_UNAVAILABLE' }));
      return;
    }

    if (!existing) {
      res.statusCode = 404;
      res.end(JSON.stringify({ error: 'RFQ not found' }));
      return;
    }

    if (existing.isErased && internalNote !== undefined) {
      res.statusCode = 409;
      res.end(
        JSON.stringify({
          error:
            'Cannot add notes to an erased RFQ; personal data has been permanently removed.',
          code: 'RFQ_ERASED',
        })
      );
      return;
    }

    const updatedNotes = internalNote
      ? [...(existing.internalNotes || []), internalNote.trim()]
      : existing.internalNotes;

    // Establish authoritative closure timestamp on transition into Won/Lost
    let closedAt = existing.closedAt;
    if (status && (status === 'Won' || status === 'Lost') && existing.status !== 'Won' && existing.status !== 'Lost') {
      closedAt = new Date().toISOString();
    } else if (status && status !== 'Won' && status !== 'Lost' && (existing.status === 'Won' || existing.status === 'Lost')) {
      closedAt = undefined;
    }

    let updated;
    try {
      updated = await persistRFQUpdate(id, {
        status: status || existing.status,
        internalNotes: updatedNotes,
        estimatedValueUsd:
          estimatedValueUsd !== undefined ? estimatedValueUsd : existing.estimatedValueUsd,
        partnerAssigned:
          partnerAssigned !== undefined ? partnerAssigned.trim() : existing.partnerAssigned,
        closedAt,
        legalHold: legalHold !== undefined ? legalHold : existing.legalHold,
      });
    } catch (err: any) {
      console.error('[PATCH /api/admin/rfqs] Persistence failed:', err?.message || err);
      res.statusCode = 503;
      res.end(JSON.stringify({ error: 'Deal storage is unavailable.', code: 'STORAGE_UNAVAILABLE' }));
      return;
    }

    if (!updated) {
      res.statusCode = 404;
      res.end(JSON.stringify({ error: 'RFQ not found' }));
      return;
    }

    const actor = `admin:${authResult.email || 'unknown'}`;
    // If the record was erased, strictly enforce masked company name so PII is never resurrected
    const isRecordErased = Boolean(existing.isErased);
    const company = isRecordErased ? '[Redacted Company]' : (updated.companyName || updated.fullName);
    const pending: PendingDealEvent[] = [];

    if (status && status !== existing.status) {
      pending.push({
        rfqReference: id,
        type: 'deal.status_changed',
        actor,
        summary: `${company}: status ${existing.status} to ${updated.status}`,
        metadata: { from: existing.status, to: updated.status },
      });
    }
    if (internalNote) {
      pending.push({
        rfqReference: id,
        type: 'deal.note_added',
        actor,
        summary: `${company}: internal note added`,
        metadata: { noteLength: internalNote.trim().length },
      });
    }
    if (partnerAssigned && partnerAssigned.trim() !== existing.partnerAssigned) {
      pending.push({
        rfqReference: id,
        type: 'deal.partner_assigned',
        actor,
        summary: `${company}: partner set to ${partnerAssigned.trim()}`,
        metadata: { partner: partnerAssigned.trim() },
      });
    }
    if (estimatedValueUsd !== undefined && estimatedValueUsd !== existing.estimatedValueUsd) {
      pending.push({
        rfqReference: id,
        type: 'deal.value_updated',
        actor,
        summary: `${company}: estimated value updated`,
        metadata: { valueUsd: estimatedValueUsd },
      });
    }
    if (legalHold !== undefined && legalHold !== Boolean(existing.legalHold)) {
      pending.push({
        rfqReference: id,
        type: 'deal.note_added',
        actor,
        summary: `${company}: legal hold ${legalHold ? 'applied' : 'released'}`,
        metadata: { legalHold, action: legalHold ? 'legal_hold_applied' : 'legal_hold_released' },
      });
    }

    const eventsLogged = await logDealEvents(pending);

    res.statusCode = 200;
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ success: true, rfq: updated, eventsLogged }));
    return;
  }

  if (req.method === 'DELETE') {
    const payload = req.body || (await parseJsonBody(req));
    const id = payload.id;

    if (!isValidId(id)) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Invalid or missing rfq ID', code: 'VALIDATION_INVALID_ID' }));
      return;
    }

    let deleted;
    try {
      deleted = await persistRFQDelete(id);
    } catch (err: any) {
      console.error('[DELETE /api/admin/rfqs] Persistence failed:', err?.message || err);
      res.statusCode = 503;
      res.end(JSON.stringify({ error: 'Deal storage is unavailable.', code: 'STORAGE_UNAVAILABLE' }));
      return;
    }

    if (!deleted) {
      res.statusCode = 404;
      res.end(JSON.stringify({ error: 'RFQ not found or already deleted' }));
      return;
    }

    // The audit trail is intentionally independent of the deal row, so the deletion
    // event survives the record it describes.
    await logDealEvents([
      {
        rfqReference: id,
        type: 'deal.deleted',
        actor: `admin:${authResult.email || 'unknown'}`,
        summary: `Deal ${id} deleted from the pipeline`,
        metadata: {},
      },
    ]);

    res.statusCode = 200;
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ success: true, message: `RFQ ${id} deleted successfully.` }));
    return;
  }

  res.statusCode = 405;
  res.end(JSON.stringify({ error: 'Method not allowed' }));
}
