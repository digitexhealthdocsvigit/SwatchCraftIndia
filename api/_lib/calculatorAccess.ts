/**
 * Centralized Server-Side Access Policy for the Fabric Consumption Calculator.
 *
 * Policy Rules:
 * 1. One centralized configuration variable: process.env.CALCULATOR_LAUNCH_DATE (YYYY-MM-DD, UTC).
 * 2. If CALCULATOR_LAUNCH_DATE is unset, empty, or malformed: access remains OPEN
 *    (development, preview, and pre-launch deployments never accidentally lock users out).
 * 3. Before the launch date: OPEN.
 * 4. Day 1 through Day 30 (inclusive, i.e., 0 <= elapsed < 30 days from launch 00:00:00 UTC): OPEN.
 * 5. After Day 30 (elapsed >= 30 days): FREE forever, but requires authenticated user access
 *    verified server-side via Supabase Auth. No payment, no subscription, no billing.
 */

export const FREE_OPEN_WINDOW_DAYS = 30;
export const MS_PER_DAY = 86_400_000;
export const CUSTOMER_SESSION_COOKIE = 'samplinghub_customer_token';

export type CalculatorAccessMode =
  | 'open_unconfigured'
  | 'open_pre_launch'
  | 'open_free_window'
  | 'auth_required';

export interface CalculatorCustomerUser {
  id: string;
  email: string;
  fullName?: string;
  company?: string;
  country?: string;
}

export interface CalculatorAccessDecision {
  accessAllowed: boolean;
  mode: CalculatorAccessMode;
  requiresAuth: boolean;
  authenticated: boolean;
  launchDate: string | null;
  freeWindowEndsAt: string | null;
  daysRemaining: number | null;
  serverTimeUtc: string;
  reason: string;
  user: CalculatorCustomerUser | null;
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseLaunchDateUtc(rawValue: string | undefined | null): {
  valid: boolean;
  isoDate: string | null;
  startMs: number | null;
} {
  if (!rawValue || typeof rawValue !== 'string') {
    return { valid: false, isoDate: null, startMs: null };
  }
  const trimmed = rawValue.trim();
  const match = trimmed.match(ISO_DATE_RE);
  if (!match) {
    return { valid: false, isoDate: null, startMs: null };
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dateObj = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));

  // Guard against calendar rollovers like 2026-02-31
  if (
    dateObj.getUTCFullYear() !== year ||
    dateObj.getUTCMonth() !== month - 1 ||
    dateObj.getUTCDate() !== day
  ) {
    return { valid: false, isoDate: null, startMs: null };
  }

  return {
    valid: true,
    isoDate: trimmed,
    startMs: dateObj.getTime(),
  };
}

export function evaluateCalculatorAccess(options: {
  launchDateEnv?: string | null;
  now?: Date;
  authenticatedUser?: CalculatorCustomerUser | null;
}): CalculatorAccessDecision {
  const nowDate = options.now instanceof Date ? options.now : new Date();
  const nowMs = nowDate.getTime();
  const serverTimeUtc = nowDate.toISOString();
  const user = options.authenticatedUser || null;
  const authenticated = Boolean(user && user.id && user.email);

  const rawLaunch =
    options.launchDateEnv !== undefined
      ? options.launchDateEnv
      : process.env.CALCULATOR_LAUNCH_DATE;

  const parsed = parseLaunchDateUtc(rawLaunch);

  // Rule 1: Unset / empty / invalid -> always OPEN
  if (!parsed.valid || parsed.startMs === null || !parsed.isoDate) {
    return {
      accessAllowed: true,
      mode: 'open_unconfigured',
      requiresAuth: false,
      authenticated,
      launchDate: null,
      freeWindowEndsAt: null,
      daysRemaining: null,
      serverTimeUtc,
      reason: 'Open access active (official launch date not yet configured).',
      user,
    };
  }

  const freeWindowEndMs = parsed.startMs + FREE_OPEN_WINDOW_DAYS * MS_PER_DAY;
  const freeWindowEndsAt = new Date(freeWindowEndMs).toISOString();

  // Rule 2: Before official launch date -> OPEN
  if (nowMs < parsed.startMs) {
    return {
      accessAllowed: true,
      mode: 'open_pre_launch',
      requiresAuth: false,
      authenticated,
      launchDate: parsed.isoDate,
      freeWindowEndsAt,
      daysRemaining: FREE_OPEN_WINDOW_DAYS,
      serverTimeUtc,
      reason: `Open preview access active before official launch on ${parsed.isoDate}.`,
      user,
    };
  }

  // Rule 3: Day 1 through Day 30 (0 <= elapsed < 30 * 86,400,000 ms) -> OPEN
  if (nowMs < freeWindowEndMs) {
    const remainingMs = freeWindowEndMs - nowMs;
    const daysRemaining = Math.max(1, Math.ceil(remainingMs / MS_PER_DAY));
    return {
      accessAllowed: true,
      mode: 'open_free_window',
      requiresAuth: false,
      authenticated,
      launchDate: parsed.isoDate,
      freeWindowEndsAt,
      daysRemaining,
      serverTimeUtc,
      reason: `Free 30-day open access active (${daysRemaining} day${daysRemaining === 1 ? '' : 's'} remaining before free registration is required).`,
      user,
    };
  }

  // Rule 4: After Day 30 -> Free permanently, but requires registered authenticated user
  return {
    accessAllowed: authenticated,
    mode: 'auth_required',
    requiresAuth: true,
    authenticated,
    launchDate: parsed.isoDate,
    freeWindowEndsAt,
    daysRemaining: 0,
    serverTimeUtc,
    reason: authenticated
      ? 'Authenticated free access granted.'
      : 'The 30-day open launch period has ended. Register or sign in for free permanent access.',
    user,
  };
}

/**
 * Verifies a Supabase Auth access token server-side via GoTrue GET /auth/v1/user.
 * Never trusts client claims; never exposes service-role keys.
 */
export async function verifySupabaseCustomerToken(
  accessToken: string | undefined
): Promise<CalculatorCustomerUser | null> {
  if (!accessToken || typeof accessToken !== 'string' || accessToken.trim().length < 20) {
    return null;
  }
  const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const apiKey = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!supabaseUrl || !apiKey) {
    return null;
  }

  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${accessToken.trim()}`,
      },
    });
    if (!res.ok) return null;
    const data: any = await res.json().catch(() => null);
    if (!data || !data.id || !data.email) return null;
    const meta = data.user_metadata && typeof data.user_metadata === 'object' ? data.user_metadata : {};
    return {
      id: String(data.id),
      email: String(data.email),
      fullName: typeof meta.full_name === 'string' ? meta.full_name : undefined,
      company: typeof meta.company === 'string' ? meta.company : undefined,
      country: typeof meta.country === 'string' ? meta.country : undefined,
    };
  } catch {
    return null;
  }
}

export function isSupabaseCustomerAuthConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL &&
      (process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)
  );
}
