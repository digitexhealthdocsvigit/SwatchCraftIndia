import type { IncomingMessage, ServerResponse } from 'node:http';
import { applyCors, buildClearedSessionCookie } from '../_lib/auth.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  applyCors(req, res, 'POST, GET, OPTIONS', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  // Clear cookie
  res.setHeader('Set-Cookie', buildClearedSessionCookie());
  res.setHeader('Content-Type', 'application/json');
  res.statusCode = 200;
  res.end(JSON.stringify({ success: true, message: 'Logged out successfully' }));
}
