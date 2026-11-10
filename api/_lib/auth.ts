import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

/**
 * Admin authentication helpers.
 *
 * SECURITY NOTES
 * - There are NO built-in fallback secrets or password hashes. If ADMIN_SESSION_SECRET or
 *   ADMIN_PASSWORD_HASH are not configured on the server, authentication fails closed.
 * - Secrets are read lazily at call time so they never get captured at module load.
 * - Session tokens are only ever delivered to the browser inside an HttpOnly cookie.
 *   They are never returned in a JSON body and are never readable from page JavaScript.
 */

const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours
export const SESSION_COOKIE_NAME = 'samplinghub_admin_token';

function getSessionSecret(): string | undefined {
  const secret = process.env.ADMIN_SESSION_SECRET;
  // Require a reasonably long random secret; short values are treated as unconfigured.
  return secret && secret.length >= 32 ? secret : undefined;
}

// Expected admin credential digest: lowercase hex SHA-256 of "email:password".
function getExpectedDigest(): string | undefined {
  const hash = process.env.ADMIN_PASSWORD_HASH;
  return hash && /^[a-fA-F0-9]{64}$/.test(hash) ? hash.toLowerCase() : undefined;
}

export function isAuthConfigured(): boolean {
  return Boolean(getSessionSecret() && getExpectedDigest());
}

export function isProductionRuntime(): boolean {
  return (
    process.env.NODE_ENV === 'production' ||
    process.env.VERCEL_ENV === 'production' ||
    process.env.VERCEL_ENV === 'preview' ||
    process.env.VERCEL === '1'
  );
}

// Rate limiting in-memory map: IP -> { attempts: number, resetAt: number }
// NOTE: per-instance only. A shared store is required for strict global enforcement.
const loginRateLimitMap = new Map<string, { attempts: number; resetAt: number }>();

export function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const record = loginRateLimitMap.get(ip);

  if (!record || now > record.resetAt) {
    loginRateLimitMap.set(ip, { attempts: 1, resetAt: now + 15 * 60 * 1000 }); // 15 minute window
    return { allowed: true };
  }

  if (record.attempts >= 5) {
    const retryAfterSeconds = Math.ceil((record.resetAt - now) / 1000);
    return { allowed: false, retryAfterSeconds };
  }

  record.attempts += 1;
  return { allowed: true };
}

export function resetLoginRateLimit(ip: string): void {
  loginRateLimitMap.delete(ip);
}

export function verifyCredentials(identifier: string, pass: string): boolean {
  const expected = getExpectedDigest();
  if (!expected) return false; // fail closed when not configured

  const normalized = `${identifier.trim().toLowerCase()}:${pass}`;
  const hash = crypto.createHash('sha256').update(normalized).digest('hex');

  const bufA = Buffer.from(hash, 'utf8');
  const bufB = Buffer.from(expected, 'utf8');

  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function generateSessionToken(email: string): string {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error('ADMIN_AUTH_UNCONFIGURED');
  }
  const expiry = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ email, expiry })).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string | undefined): { valid: boolean; email?: string } {
  const secret = getSessionSecret();
  if (!secret) return { valid: false }; // fail closed when not configured
  if (!token || typeof token !== 'string') return { valid: false };
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };

  const [payload, signature] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');

  const bufSig = Buffer.from(signature, 'utf8');
  const bufExpected = Buffer.from(expectedSig, 'utf8');

  if (bufSig.length !== bufExpected.length) return { valid: false };
  if (!crypto.timingSafeEqual(bufSig, bufExpected)) return { valid: false };

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.expiry || Date.now() > data.expiry) {
      return { valid: false };
    }
    return { valid: true, email: data.email };
  } catch {
    return { valid: false };
  }
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const list: Record<string, string> = {};
  if (!cookieHeader) return list;

  cookieHeader.split(';').forEach((cookie) => {
    const parts = cookie.split('=');
    const name = parts.shift()?.trim();
    if (name) {
      try {
        list[name] = decodeURIComponent(parts.join('=').trim());
      } catch {
        // Ignore malformed cookie values
      }
    }
  });

  return list;
}

/**
 * Reads and verifies the admin session from the HttpOnly cookie ONLY.
 * Authorization headers are intentionally not accepted.
 */
export function getSessionFromRequest(req: IncomingMessage): { valid: boolean; email?: string } {
  const cookies = parseCookies(req.headers.cookie);
  return verifySessionToken(cookies[SESSION_COOKIE_NAME]);
}

export function buildSessionCookie(token: string): string {
  return [
    `${SESSION_COOKIE_NAME}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
    isProductionRuntime() ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
}

export function buildClearedSessionCookie(): string {
  return [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Max-Age=0',
    isProductionRuntime() ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
}

// ---------------------------------------------------------------------------
// CORS: strict allowlist. No wildcard origins on any endpoint.
// ---------------------------------------------------------------------------

function getAllowedOrigins(): string[] {
  const configured = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  return ['https://www.samplinghub.world', 'https://samplinghub.world', ...configured];
}

export function isAllowedOrigin(origin: string | undefined): boolean {
  return Boolean(origin && getAllowedOrigins().includes(origin));
}

/**
 * Applies CORS headers only for allowlisted origins. Same-origin browser requests (the SPA
 * calling its own /api routes) do not need CORS headers at all.
 */
export function applyCors(
  req: IncomingMessage,
  res: ServerResponse,
  methods: string,
  headers = 'Content-Type'
): void {
  res.setHeader('Vary', 'Origin');
  const origin = req.headers.origin;
  if (typeof origin === 'string' && isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', methods);
    res.setHeader('Access-Control-Allow-Headers', headers);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }
}

/**
 * CSRF defence-in-depth for state-changing admin requests. Browsers always send Origin on
 * cross-site and same-site mutations; if present it must be allowlisted or match the host.
 */
export function isTrustedOrigin(req: IncomingMessage): boolean {
  const origin = req.headers.origin;
  if (!origin || typeof origin !== 'string') return true; // non-browser client / same-origin GET
  if (isAllowedOrigin(origin)) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}
