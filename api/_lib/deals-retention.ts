/**
 * Deals Retention Policy and Dry-Run Reporting (Scope D4).
 *
 * Implements the owner-approved 24-calendar-month closed-deal retention evaluation.
 *
 * Requirements:
 * 1. Retention clock starts strictly on the date the deal transitioned to a closed status ('Won' | 'Lost').
 * 2. Does NOT fall back to submission time; unrecorded closure dates are excluded until reconciled.
 * 3. Uses calendar-month arithmetic with day clamping for leap years and month ends.
 * 4. Closed deals older than 24 calendar months become eligible for archival/purging.
 * 5. Any deal with an active legal hold (persisted flag or tag) is strictly exempt.
 * 6. Audit events associated with purged deals are redacted (under D1) to preserve audit continuity.
 * 7. This module performs purely dry-run analysis. It NEVER executes database deletions.
 */

export const CLOSED_DEAL_STATUSES = ['Won', 'Lost'] as const;
export type ClosedDealStatus = (typeof CLOSED_DEAL_STATUSES)[number];

export const DEFAULT_RETENTION_PERIOD_MONTHS = 24;

export interface RetentionEvaluationCandidate {
  id: string;
  status: string;
  closedAt: string;
  ageMonths: number;
  eligibleForPurge: boolean;
  hasLegalHold: boolean;
  reason: string;
}

export interface RetentionDryRunResult {
  evaluatedAt: string;
  retentionPeriodMonths: number;
  totalEvaluated: number;
  eligibleCount: number;
  exemptLegalHoldCount: number;
  activeIgnoredCount: number;
  candidates: RetentionEvaluationCandidate[];
}

export interface RetentionEvaluationOptions {
  now?: Date;
  retentionMonths?: number;
  legalHoldIds?: string[];
  statusTransitionsMap?: Map<string, string>;
}

/**
 * Adds exact calendar months to a UTC date with day-of-month clamping.
 * Handles leap years (e.g. 29 Feb + 24 months -> 28 Feb non-leap) and month-end boundaries.
 */
export function addCalendarMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  const originalDay = result.getUTCDate();
  const targetMonth = result.getUTCMonth() + months;
  result.setUTCMonth(targetMonth, 1);
  const daysInTargetMonth = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)
  ).getUTCDate();
  result.setUTCDate(Math.min(originalDay, daysInTargetMonth));
  return result;
}

function hasLegalHoldIndicator(rfq: any, explicitHoldIds: Set<string>): boolean {
  if (explicitHoldIds.has(String(rfq?.id))) return true;
  if (rfq?.legalHold === true) return true;
  if (Array.isArray(rfq?.internalNotes)) {
    const hasNoteTag = rfq.internalNotes.some(
      (note: unknown) => typeof note === 'string' && note.toUpperCase().includes('[LEGAL_HOLD]')
    );
    if (hasNoteTag) return true;
  }
  return false;
}

/**
 * Pure evaluation function. Determines which deals have exceeded the 24-calendar-month
 * retention horizon and which are exempt due to legal holds, active status, or unverified closure date.
 *
 * Performs NO database writes or deletions.
 */
export function evaluateRetentionCandidates(
  rfqs: any[],
  options: RetentionEvaluationOptions = {}
): RetentionDryRunResult {
  const now = options.now || new Date();
  const retentionMonths = options.retentionMonths ?? DEFAULT_RETENTION_PERIOD_MONTHS;
  const explicitHoldIds = new Set(options.legalHoldIds || []);
  const transitionsMap = options.statusTransitionsMap;

  const candidates: RetentionEvaluationCandidate[] = [];
  let eligibleCount = 0;
  let exemptLegalHoldCount = 0;
  let activeIgnoredCount = 0;
  let totalEvaluated = 0;

  for (const rfq of Array.isArray(rfqs) ? rfqs : []) {
    if (!rfq || typeof rfq !== 'object') continue;
    totalEvaluated += 1;

    const status = String(rfq.status || '');
    const isClosed = CLOSED_DEAL_STATUSES.includes(status as ClosedDealStatus);

    if (!isClosed) {
      activeIgnoredCount += 1;
      continue;
    }

    // Authoritative closure timestamp resolution:
    // 1. Persisted rfq.closedAt
    // 2. Status transition event timestamp from options.statusTransitionsMap
    // NEVER falls back to submittedAt or now.
    let closedTime: number | null = null;
    let closedAtStr = 'UNRECORDED';

    if (typeof rfq.closedAt === 'string') {
      const parsed = Date.parse(rfq.closedAt);
      if (Number.isFinite(parsed)) {
        closedTime = parsed;
        closedAtStr = new Date(parsed).toISOString();
      }
    }

    if (closedTime === null && transitionsMap && transitionsMap.has(String(rfq.id))) {
      const transitionTimeStr = transitionsMap.get(String(rfq.id))!;
      const parsed = Date.parse(transitionTimeStr);
      if (Number.isFinite(parsed)) {
        closedTime = parsed;
        closedAtStr = new Date(parsed).toISOString();
      }
    }

    const hasLegalHold = hasLegalHoldIndicator(rfq, explicitHoldIds);

    if (closedTime === null) {
      // Unrecorded closure timestamp: exclude from purge eligibility until safely reconciled
      candidates.push({
        id: String(rfq.id),
        status,
        closedAt: closedAtStr,
        ageMonths: 0,
        eligibleForPurge: false,
        hasLegalHold,
        reason: 'Missing authoritative closure timestamp; excluded from retention purge until reconciled',
      });
      continue;
    }

    const closedDate = new Date(closedTime);
    const cutoffDate = addCalendarMonths(closedDate, retentionMonths);
    const hasExceededRetention = now.getTime() >= cutoffDate.getTime();

    // Exact elapsed calendar months
    let elapsedMonths =
      (now.getUTCFullYear() - closedDate.getUTCFullYear()) * 12 +
      (now.getUTCMonth() - closedDate.getUTCMonth());
    if (now.getUTCDate() < closedDate.getUTCDate()) {
      elapsedMonths -= 1;
    }
    const ageMonths = Math.max(0, elapsedMonths);

    let eligibleForPurge = false;
    let reason = '';

    if (hasLegalHold) {
      exemptLegalHoldCount += 1;
      reason = 'Exempt from retention policy due to active legal hold';
    } else if (hasExceededRetention) {
      eligibleForPurge = true;
      eligibleCount += 1;
      reason = `Deal closed on ${closedAtStr} has exceeded 24 calendar months (cutoff was ${cutoffDate.toISOString()})`;
    } else {
      reason = `Within active retention window; 24-month cutoff date is ${cutoffDate.toISOString()}`;
    }

    candidates.push({
      id: String(rfq.id),
      status,
      closedAt: closedAtStr,
      ageMonths,
      eligibleForPurge,
      hasLegalHold,
      reason,
    });
  }

  return {
    evaluatedAt: now.toISOString(),
    retentionPeriodMonths: retentionMonths,
    totalEvaluated,
    eligibleCount,
    exemptLegalHoldCount,
    activeIgnoredCount,
    candidates,
  };
}
