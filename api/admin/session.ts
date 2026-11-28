import type { IncomingMessage, ServerResponse } from 'node:http';
import { getSessionFromRequest, applyCors, buildClearedSessionCookie } from '../_lib/auth.js';

function isLogoutRoute(url?: string): boolean {
  if (!url) return false;
  return url.includes('/api/admin/logout') || /[?&]action=logout(?:&|$)/.test(url);
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (isLogoutRoute(req.url)) {
    applyCors(req, res, 'POST, GET, OPTIONS', 'Content-Type');

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    res.setHeader('Set-Cookie', buildClearedSessionCookie());
    res.setHeader('Content-Type', 'application/json');
    res.statusCode = 200;
    res.end(JSON.stringify({ success: true, message: 'Logged out successfully' }));
    return;
  }

  applyCors(req, res, 'GET, OPTIONS', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const result = getSessionFromRequest(req);

  res.setHeader('Content-Type', 'application/json');
  if (!result.valid) {
    res.statusCode = 401;
    res.end(JSON.stringify({ authenticated: false, error: 'Unauthorized or expired session' }));
    return;
  }

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      authenticated: true,
      user: {
        email: result.email,
        role: 'superadmin',
      },
    })
  );
}
