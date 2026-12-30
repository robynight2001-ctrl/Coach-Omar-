import type { ServerResponse } from 'node:http';
import {
  type ServerlessRequest,
  extractBearerToken,
  sendJson,
  verifySessionToken,
} from '../_lib/adminAuth.js';

export default function handler(req: ServerlessRequest, res: ServerResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  const token = extractBearerToken(req);
  const session = token ? verifySessionToken(token) : null;
  if (!session) {
    sendJson(res, 401, { ok: false, error: 'Unauthorized' });
    return;
  }

  sendJson(res, 200, {
    ok: true,
    username: session.sub,
    expiresAt: session.exp,
  });
}
