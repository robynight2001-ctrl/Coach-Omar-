import type { ServerResponse } from 'node:http';
import {
  type ServerlessRequest,
  extractBearerToken,
  revokeSessionToken,
  sendJson,
  verifySessionToken,
} from '../_lib/adminAuth.js';

export default function handler(req: ServerlessRequest, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  const token = extractBearerToken(req);
  if (token) {
    const session = verifySessionToken(token);
    if (session) {
      revokeSessionToken(session);
    }
  }

  sendJson(res, 200, { ok: true });
}
