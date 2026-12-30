import type { ServerResponse } from 'node:http';
import {
  type ServerlessRequest,
  checkRateLimit,
  clearFailedAttempts,
  createSessionToken,
  getCanonicalAdminUsername,
  getClientIp,
  readJsonBody,
  recordFailedAttempt,
  sendJson,
  verifyAdminCredentials,
} from '../_lib/adminAuth.js';

export default async function handler(req: ServerlessRequest, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(ip)) {
    sendJson(res, 429, {
      ok: false,
      error: 'Too many login attempts. Please wait 15 minutes and try again.',
    });
    return;
  }

  const body = await readJsonBody(req);
  const username = typeof body.username === 'string' ? body.username : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!username.trim() || !password) {
    sendJson(res, 400, {
      ok: false,
      error: 'Username and password are required.',
    });
    return;
  }

  if (!verifyAdminCredentials(username, password)) {
    recordFailedAttempt(ip);
    sendJson(res, 401, {
      ok: false,
      error: 'Invalid username or password.',
    });
    return;
  }

  clearFailedAttempts(ip);
  const canonicalUser = getCanonicalAdminUsername();
  const { token, expiresAt } = createSessionToken(canonicalUser);

  sendJson(res, 200, {
    ok: true,
    token,
    username: canonicalUser,
    expiresAt,
  });
}
