import type { IncomingMessage, ServerResponse } from 'node:http';
import { applyCors, parseCookies, isTrustedOrigin } from '../_lib/auth.js';
import {
  CUSTOMER_SESSION_COOKIE,
  evaluateCalculatorAccess,
  verifySupabaseCustomerToken,
  isSupabaseCustomerAuthConfigured,
} from '../_lib/calculatorAccess.js';

/**
 * Authoritative Server-Side Access Gate for /tools/fabric-consumption-calculator.
 *
 * GET  /api/tools/calculator-access
 *   Returns the server-clock access decision (open vs auth_required) and verified
 *   customer session state. Never trusts browser clocks.
 *
 * POST /api/tools/calculator-access
 *   Enforces server-side authorization before protected calculator actions (returns
 *   HTTP 401 when the 30-day launch window has elapsed and the caller is unauthenticated).
 */
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  applyCors(req, res, 'GET, POST, OPTIONS', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  if (req.method === 'POST' && !isTrustedOrigin(req)) {
    res.statusCode = 403;
    res.end(JSON.stringify({ error: 'Forbidden: untrusted origin' }));
    return;
  }

  const cookies = parseCookies(req.headers.cookie);
  const customerToken = cookies[CUSTOMER_SESSION_COOKIE];
  const authenticatedUser = customerToken
    ? await verifySupabaseCustomerToken(customerToken)
    : null;

  const decision = evaluateCalculatorAccess({
    authenticatedUser,
  });

  if (req.method === 'POST' && !decision.accessAllowed) {
    res.statusCode = 401;
    res.end(
      JSON.stringify({
        ...decision,
        authConfigured: isSupabaseCustomerAuthConfigured(),
        error: 'AUTHENTICATION_REQUIRED',
      })
    );
    return;
  }

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      ...decision,
      authConfigured: isSupabaseCustomerAuthConfigured(),
    })
  );
}
