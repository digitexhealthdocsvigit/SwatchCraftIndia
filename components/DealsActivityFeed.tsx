import React, { useCallback, useEffect, useRef, useState } from 'react';
import { buildFeedQuery, isAbortError, mergeFeedEvents } from './dealsFeedCursor.ts';

interface DealEvent {
  id: string;
  rfqReference: string;
  type: string;
  actor: string;
  summary: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

interface Props {
  /** Increment to force an immediate refresh after an admin action. */
  refreshToken?: number;
  onUnauthorized: () => void;
}

const POLL_INTERVAL_MS = 5000;

const TYPE_STYLE: Record<string, { dot: string; label: string }> = {
  'deal.created': { dot: 'bg-blue-500', label: 'Intake' },
  'deal.qualified': { dot: 'bg-emerald-500', label: 'Agent' },
  'deal.status_changed': { dot: 'bg-amber-500', label: 'Status' },
  'deal.note_added': { dot: 'bg-purple-500', label: 'Note' },
  'deal.partner_assigned': { dot: 'bg-teal-500', label: 'Partner' },
  'deal.value_updated': { dot: 'bg-indigo-500', label: 'Value' },
  'deal.deleted': { dot: 'bg-red-500', label: 'Deleted' },
};

function formatRelative(iso: string, now: number): string {
  const timestamp = Date.parse(iso);
  if (!Number.isFinite(timestamp)) return 'unknown time';
  const seconds = Math.max(0, Math.round((now - timestamp) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(timestamp).toLocaleDateString();
}

const DealsActivityFeed: React.FC<Props> = ({ refreshToken = 0, onUnauthorized }) => {
  const [events, setEvents] = useState<DealEvent[]>([]);
  const [state, setState] = useState<'loading' | 'live' | 'error'>('loading');
  const [lastSyncedAt, setLastSyncedAt] = useState<number>(Date.now());
  const [now, setNow] = useState<number>(Date.now());

  const eventsRef = useRef<DealEvent[]>([]);
  const seenIdsRef = useRef<string[]>([]);
  const sinceRef = useRef<string | undefined>(undefined);
  const abortRef = useRef<AbortController | null>(null);

  const fetchEvents = useCallback(
    async (initial: boolean) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch(`/api/admin/events?${buildFeedQuery(initial, sinceRef.current)}`, {
          credentials: 'same-origin',
          cache: 'no-store',
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (res.status === 401) {
          onUnauthorized();
          return;
        }

        if (!res.ok) {
          setState('error');
          return;
        }

        const json = await res.json();
        if (controller.signal.aborted) return;

        const incoming: DealEvent[] = Array.isArray(json.events) ? json.events : [];
        const merged = mergeFeedEvents(eventsRef.current, incoming, seenIdsRef.current);

        seenIdsRef.current = merged.seenIds;
        if (merged.events !== eventsRef.current) {
          eventsRef.current = merged.events;
          setEvents(merged.events);
        }
        if (merged.cursor) sinceRef.current = merged.cursor;

        setState('live');
        setLastSyncedAt(Date.now());
      } catch (err) {
        if (isAbortError(err) || controller.signal.aborted) return;
        setState('error');
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }
    },
    [onUnauthorized]
  );

  useEffect(() => {
    fetchEvents(true);
    const poll = setInterval(() => {
      if (document.visibilityState === 'visible') fetchEvents(false);
    }, POLL_INTERVAL_MS);
    return () => {
      clearInterval(poll);
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, [fetchEvents]);

  useEffect(() => {
    if (refreshToken > 0) fetchEvents(false);
  }, [refreshToken, fetchEvents]);

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(tick);
  }, []);

  return (
    <section
      aria-label="Live deal activity"
      className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
    >
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 bg-gray-50/60">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            {state === 'live' && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
            )}
            <span
              className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                state === 'error' ? 'bg-red-500' : 'bg-emerald-500'
              }`}
            />
          </span>
          <h3 className="text-[11px] font-black uppercase tracking-widest text-[#1e3a5f]">
            Live Deal Activity
          </h3>
          <span className="text-[10px] font-bold text-gray-400 uppercase">
            {state === 'error' ? 'log unavailable' : 'event log'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {state === 'live' && (
            <span className="text-[10px] font-medium text-gray-400">
              synced {new Date(lastSyncedAt).toLocaleTimeString()}
            </span>
          )}
          <button
            type="button"
            onClick={() => fetchEvents(false)}
            className="text-[10px] font-black uppercase tracking-wider text-[#8B6F47] hover:text-[#1e3a5f] transition"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="max-h-48 overflow-y-auto divide-y divide-gray-50" aria-live="polite">
        {events.length === 0 ? (
          <p className="px-5 py-6 text-xs text-gray-400">
            {state === 'loading'
              ? 'Loading deal activity…'
              : state === 'error'
                ? 'Deal activity log is unavailable. Admin actions still work; events may be missing.'
                : 'No deal activity recorded yet. New inquiries appear here automatically.'}
          </p>
        ) : (
          events.map((event) => {
            const style = TYPE_STYLE[event.type] || { dot: 'bg-gray-400', label: 'Event' };
            return (
              <div key={event.id} className="px-5 py-2.5 flex items-start gap-3">
                <span className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${style.dot}`} />
                <div className="min-w-0 flex-grow">
                  <p className="text-xs font-semibold text-slate-700 leading-snug truncate">
                    {event.summary}
                  </p>
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    <span className="font-bold uppercase tracking-wider">{style.label}</span>
                    {' · '}
                    <span className="font-mono">{event.rfqReference}</span>
                    {' · '}
                    {event.actor}
                    {' · '}
                    {formatRelative(event.createdAt, now)}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};

export default DealsActivityFeed;
