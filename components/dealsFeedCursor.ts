/**
 * Pure helpers for the Deals activity feed.
 *
 * The feed uses an inclusive (`gte`) timestamp cursor plus ID-based deduplication.
 * A timestamp-only `gt` cursor silently drops events that share the cursor's
 * millisecond, which is common because Postgres `now()` is transaction-scoped.
 */

export interface FeedEventLike {
  id: string;
  createdAt: string;
}

export const FEED_PAGE_LIMIT = 20;
export const FEED_MAX_RETAINED = 40;
export const FEED_MAX_SEEN_IDS = 200;

export function isAbortError(error: unknown): boolean {
  return Boolean(
    error && typeof error === 'object' && (error as { name?: string }).name === 'AbortError'
  );
}

function timestamp(value: string): number {
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Builds the feed query string. Initial loads omit the cursor entirely (newest page),
 * incremental polls send the inclusive cursor.
 */
export function buildFeedQuery(
  initial: boolean,
  cursor: string | undefined,
  limit: number = FEED_PAGE_LIMIT
): string {
  const params = new URLSearchParams({ limit: String(limit) });
  if (!initial && cursor) params.set('since', cursor);
  return params.toString();
}

export interface MergeFeedResult<T extends FeedEventLike> {
  events: T[];
  seenIds: string[];
  /** New inclusive cursor, only when genuinely new events were merged. */
  cursor?: string;
}

/**
 * Merges a fetched page into the retained feed.
 *
 * - deduplicates by event ID against both the retained list and a bounded seen list
 * - keeps descending `createdAt` order
 * - advances the cursor only from the newest genuinely new event, never from
 *   `incoming[0]` (which may be a duplicate or out of order)
 * - bounds retained rows and dedupe state
 */
export function mergeFeedEvents<T extends FeedEventLike>(
  previous: T[],
  incoming: T[],
  seenIds: string[],
  maxRetained: number = FEED_MAX_RETAINED,
  maxSeenIds: number = FEED_MAX_SEEN_IDS
): MergeFeedResult<T> {
  const seen = new Set(seenIds);
  const accepted: T[] = [];

  for (const event of incoming) {
    if (!event || typeof event.id !== 'string' || event.id.length === 0) continue;
    if (seen.has(event.id)) continue;
    seen.add(event.id);
    accepted.push(event);
  }

  if (accepted.length === 0) {
    return { events: previous, seenIds: Array.from(seen).slice(-maxSeenIds) };
  }

  const acceptedIds = new Set(accepted.map((event) => event.id));
  const merged = [...accepted, ...previous.filter((event) => !acceptedIds.has(event.id))];
  merged.sort((a, b) => timestamp(b.createdAt) - timestamp(a.createdAt));

  const events = merged.slice(0, maxRetained);
  const cursor = accepted.reduce(
    (newest, event) => (timestamp(event.createdAt) >= timestamp(newest) ? event.createdAt : newest),
    accepted[0].createdAt
  );

  return { events, seenIds: Array.from(seen).slice(-maxSeenIds), cursor };
}
