import type { IncomingMessage, ServerResponse } from 'node:http';
import { getSessionFromRequest, applyCors } from '../_lib/auth.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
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
