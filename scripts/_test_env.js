/**
 * Test-only environment bootstrap.
 * Generates EPHEMERAL, random admin credentials for each test run so the application never
 * needs (and never contains) built-in fallback secrets. Nothing here is a real credential.
 */
import crypto from 'node:crypto';

export const TEST_ADMIN_EMAIL = 'test-admin@example.invalid';
export const TEST_ADMIN_PASSWORD = crypto.randomBytes(16).toString('hex');

process.env.ADMIN_SESSION_SECRET = crypto.randomBytes(32).toString('hex');
process.env.ADMIN_PASSWORD_HASH = crypto
  .createHash('sha256')
  .update(`${TEST_ADMIN_EMAIL}:${TEST_ADMIN_PASSWORD}`)
  .digest('hex');
