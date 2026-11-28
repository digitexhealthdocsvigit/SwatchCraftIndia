import type { IncomingMessage, ServerResponse } from 'node:http';
import { applyCors, isTrustedOrigin, isProductionRuntime } from '../_lib/auth.js';
import {
  CUSTOMER_SESSION_COOKIE,
  isSupabaseCustomerAuthConfigured,
} from '../_lib/calculatorAccess.js';

interface RequestWithBody extends IncomingMessage {
  body?: any;
}

const CUSTOMER_COOKIE_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

// Per-instance rate limit for public auth attempts (10 attempts per 15 min per IP)
const authRateMap = new Map<string, { attempts: number; resetAt: number }>();

function checkCustomerAuthRateLimit(ip: string): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const entry = authRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    authRateMap.set(ip, { attempts: 1, resetAt: now + 15 * 60 * 1000 });
    return { allowed: true };
  }
  if (entry.attempts >= 10) {
    return { allowed: false, retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000) };
  }
  entry.attempts += 1;
  return { allowed: true };
}

function getClientIp(req: IncomingMessage): string {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function buildCustomerCookie(token: string): string {
  return [
    `${CUSTOMER_SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${CUSTOMER_COOKIE_TTL_SECONDS}`,
    isProductionRuntime() ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
}

function buildClearedCustomerCookie(): string {
  return [
    `${CUSTOMER_SESSION_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Max-Age=0',
    isProductionRuntime() ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
}

function parseJsonBody(req: IncomingMessage): Promise<any> {
  return new Promise((resolve) => {
    let body = '';
    let aborted = false;
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 16_384) {
        aborted = true;
      }
    });
    req.on('end', () => {
      if (aborted) {
        resolve(null);
        return;
      }
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        resolve(null);
      }
    });
  });
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Public Customer Registration, Login & Logout for the Free Fabric Calculator.
 *
 * Uses the existing Supabase project's GoTrue Auth API strictly server-side so
 * zero Supabase keys or access tokens are ever exposed to browser JavaScript.
 * Admin authentication (samplinghub_admin_token) remains completely separate.
 */
export default async function handler(req: RequestWithBody, res: ServerResponse) {
  applyCors(req, res, 'POST, OPTIONS', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  if (!isTrustedOrigin(req)) {
    res.statusCode = 403;
    res.end(JSON.stringify({ error: 'Forbidden: untrusted origin' }));
    return;
  }

  const payload = req.body ?? (await parseJsonBody(req));
  if (!payload || typeof payload !== 'object') {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Invalid JSON request body' }));
    return;
  }

  const action = typeof payload.action === 'string' ? payload.action.trim().toLowerCase() : '';

  if (action === 'logout') {
    res.setHeader('Set-Cookie', buildClearedCustomerCookie());
    res.statusCode = 200;
    res.end(JSON.stringify({ success: true, authenticated: false }));
    return;
  }

  if (action !== 'register' && action !== 'login') {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Invalid action. Expected register, login, or logout.' }));
    return;
  }

  const rateCheck = checkCustomerAuthRateLimit(getClientIp(req));
  if (!rateCheck.allowed) {
    res.setHeader('Retry-After', String(rateCheck.retryAfterSeconds || 60));
    res.statusCode = 429;
    res.end(JSON.stringify({ error: 'Too many authentication attempts. Please try again shortly.' }));
    return;
  }

  if (!isSupabaseCustomerAuthConfigured()) {
    res.statusCode = 503;
    res.end(
      JSON.stringify({
        error: 'AUTH_UNCONFIGURED: Customer registration service is not configured on this environment.',
      })
    );
    return;
  }

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (!EMAIL_RE.test(email) || email.length > 160) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Please enter a valid business email address.' }));
    return;
  }
  if (password.length < 8 || password.length > 128) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Password must be between 8 and 128 characters.' }));
    return;
  }

  const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const apiKey = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';

  if (action === 'register') {
    const fullName = typeof payload.fullName === 'string' ? payload.fullName.trim() : '';
    const company = typeof payload.company === 'string' ? payload.company.trim() : '';
    const country = typeof payload.country === 'string' ? payload.country.trim() : '';

    if (fullName.length < 2 || fullName.length > 120) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Full name is required (2–120 characters).' }));
      return;
    }
    if (company.length < 2 || company.length > 140) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Company name is required (2–140 characters).' }));
      return;
    }
    if (country.length < 2 || country.length > 80) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Country is required (2–80 characters).' }));
      return;
    }

    try {
      const signupRes = await fetch(`${supabaseUrl}/auth/v1/signup`, {
        method: 'POST',
        headers: {
          apikey: apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
          data: {
            full_name: fullName,
            company,
            country,
          },
        }),
      });

      const signupJson: any = await signupRes.json().catch(() => ({}));
      if (!signupRes.ok) {
        const msg =
          signupJson?.msg ||
          signupJson?.error_description ||
          signupJson?.message ||
          'Registration failed. Please verify your details or sign in if you already have an account.';
        res.statusCode = signupRes.status === 422 ? 409 : 400;
        res.end(JSON.stringify({ error: String(msg) }));
        return;
      }

      const accessToken = signupJson?.access_token;
      const userObj = signupJson?.user || signupJson;
      if (typeof accessToken === 'string' && accessToken.length >= 20) {
        res.setHeader('Set-Cookie', buildCustomerCookie(accessToken));
        res.statusCode = 201;
        res.end(
          JSON.stringify({
            success: true,
            authenticated: true,
            emailConfirmationRequired: false,
            user: {
              id: userObj?.id || '',
              email,
              fullName,
              company,
              country,
            },
          })
        );
        return;
      }

      // Supabase email confirmation enabled: account created, user must confirm email before login
      res.statusCode = 201;
      res.end(
        JSON.stringify({
          success: true,
          authenticated: false,
          emailConfirmationRequired: true,
          message:
            'Account created. Please verify your email address using the link sent to your inbox, then sign in.',
        })
      );
      return;
    } catch {
      res.statusCode = 503;
      res.end(JSON.stringify({ error: 'Unable to reach authentication service. Please retry.' }));
      return;
    }
  }

  // action === 'login'
  try {
    const loginRes = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        apikey: apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    const loginJson: any = await loginRes.json().catch(() => ({}));
    if (!loginRes.ok || typeof loginJson?.access_token !== 'string') {
      res.statusCode = 401;
      res.end(JSON.stringify({ error: 'Invalid email or password.' }));
      return;
    }

    const meta =
      loginJson?.user?.user_metadata && typeof loginJson.user.user_metadata === 'object'
        ? loginJson.user.user_metadata
        : {};

    res.setHeader('Set-Cookie', buildCustomerCookie(loginJson.access_token));
    res.statusCode = 200;
    res.end(
      JSON.stringify({
        success: true,
        authenticated: true,
        user: {
          id: String(loginJson.user?.id || ''),
          email: String(loginJson.user?.email || email),
          fullName: typeof meta.full_name === 'string' ? meta.full_name : undefined,
          company: typeof meta.company === 'string' ? meta.company : undefined,
          country: typeof meta.country === 'string' ? meta.country : undefined,
        },
      })
    );
  } catch {
    res.statusCode = 503;
    res.end(JSON.stringify({ error: 'Unable to reach authentication service. Please retry.' }));
  }
}
