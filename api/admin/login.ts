import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  verifyCredentials,
  generateSessionToken,
  isAuthConfigured,
  buildSessionCookie,
  isTrustedOrigin,
  checkLoginRateLimit,
  resetLoginRateLimit, applyCors } from '../_lib/auth.js';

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
  // Set CORS headers
  applyCors(req, res, 'POST, OPTIONS', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  if (!isTrustedOrigin(req)) {
    res.statusCode = 403;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Forbidden: untrusted origin' }));
    return;
  }

  // Fail closed: authentication is unavailable until the owner configures server-side secrets.
  if (!isAuthConfigured()) {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Admin authentication is not configured.', code: 'ADMIN_AUTH_UNCONFIGURED' }));
    return;
  }

  // Rate limit check
  const ip =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0].trim() ||
    req.socket.remoteAddress ||
    'unknown';

  const rateCheck = checkLoginRateLimit(ip);
  if (!rateCheck.allowed) {
    res.statusCode = 429;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Retry-After', String(rateCheck.retryAfterSeconds || 900));
    res.end(
      JSON.stringify({
        error: `Too many login attempts. Please wait ${rateCheck.retryAfterSeconds} seconds before retrying.`,
      })
    );
    return;
  }

  const payload = req.body || (await parseJsonBody(req));
  const { email, password } = payload || {};

  if (!email || !password) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Missing email or password' }));
    return;
  }

  const isValid = verifyCredentials(String(email), String(password));
  if (!isValid) {
    res.statusCode = 401;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Invalid credentials. Access Denied.' }));
    return;
  }

  // Successful login: reset rate limiter
  resetLoginRateLimit(ip);

  const token = generateSessionToken(String(email));

  // The session token is delivered ONLY via an HttpOnly cookie. It is never returned in the
  // response body, so page JavaScript can never read it.
  res.setHeader('Set-Cookie', buildSessionCookie(token));
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.statusCode = 200;
  res.end(
    JSON.stringify({
      success: true,
      user: {
        email: String(email).trim().toLowerCase(),
        role: 'superadmin',
      },
    })
  );
}
