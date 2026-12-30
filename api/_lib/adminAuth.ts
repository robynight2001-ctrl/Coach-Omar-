import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

// Ephemeral CSPRNG fallback signing key when SESSION_SECRET is not provided.
// Set SESSION_SECRET in Vercel Environment Variables so tokens stay valid across cold starts and instances.
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

// Salted scrypt verifier for the configured admin account (never stored in plaintext)
const DEFAULT_ADMIN_USERNAME = 'Omar';
const DEFAULT_ADMIN_SALT = 'f5efb06a2af491e72c4d5392eb6cba99';
const DEFAULT_ADMIN_SCRYPT_HASH =
  '81f5559bfdb85b9c6bb07e03f0510976331d378f333619d1feb8a9ac87d68640c262736f37c45dd05e0c937da4aa695eea6788f0b7573347cb8a1dab9f32da2e';

export interface SessionPayload {
  sub: string;
  role: 'admin';
  iat: number;
  exp: number;
  jti: string;
}

export type ServerlessRequest = IncomingMessage & {
  body?: unknown;
  ip?: string;
};

const revokedTokens = new Map<string, number>();

interface RateLimitRecord {
  count: number;
  resetAt: number;
}
const loginAttempts = new Map<string, RateLimitRecord>();
const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

function pruneExpiredState() {
  const now = Date.now();
  for (const [jti, exp] of revokedTokens.entries()) {
    if (exp <= now) revokedTokens.delete(jti);
  }
  for (const [ip, record] of loginAttempts.entries()) {
    if (record.resetAt <= now) loginAttempts.delete(ip);
  }
}

export function getClientIp(req: ServerlessRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return forwarded[0].split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

export function checkRateLimit(ip: string): boolean {
  pruneExpiredState();
  const now = Date.now();
  const existing = loginAttempts.get(ip);
  if (!existing || existing.resetAt <= now) {
    return true;
  }
  return existing.count < RATE_LIMIT_MAX;
}

export function recordFailedAttempt(ip: string) {
  const now = Date.now();
  const existing = loginAttempts.get(ip);
  if (!existing || existing.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    existing.count += 1;
  }
}

export function clearFailedAttempts(ip: string) {
  loginAttempts.delete(ip);
}

function timingSafeEqualString(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export function getCanonicalAdminUsername(): string {
  const envUser = process.env.ADMIN_USERNAME?.trim();
  return envUser && envUser.length > 0 ? envUser : DEFAULT_ADMIN_USERNAME;
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  const envPass = process.env.ADMIN_PASSWORD;
  const expectedUsername = getCanonicalAdminUsername();
  const userMatches = timingSafeEqualString(
    username.trim().toLowerCase(),
    expectedUsername.toLowerCase()
  );

  let passMatches = false;
  if (envPass && envPass.length > 0) {
    passMatches = timingSafeEqualString(password, envPass);
  } else {
    const derived = crypto.scryptSync(password, DEFAULT_ADMIN_SALT, 64);
    const expected = Buffer.from(DEFAULT_ADMIN_SCRYPT_HASH, 'hex');
    passMatches =
      derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  }

  return userMatches && passMatches;
}

export function createSessionToken(username: string): { token: string; expiresAt: number } {
  const now = Date.now();
  const payload: SessionPayload = {
    sub: username,
    role: 'admin',
    iat: now,
    exp: now + SESSION_TTL_MS,
    jti: crypto.randomBytes(16).toString('hex'),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return { token: `${encodedPayload}.${signature}`, expiresAt: payload.exp };
}

export function verifySessionToken(token: string): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest();
  let actualSig: Buffer;
  try {
    actualSig = Buffer.from(signature, 'base64url');
  } catch {
    return null;
  }

  if (actualSig.length !== expectedSig.length || !crypto.timingSafeEqual(actualSig, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (
      !parsed ||
      parsed.role !== 'admin' ||
      typeof parsed.exp !== 'number' ||
      typeof parsed.jti !== 'string' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    if (revokedTokens.has(parsed.jti)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function revokeSessionToken(session: SessionPayload) {
  revokedTokens.set(session.jti, session.exp);
}

export function extractBearerToken(req: ServerlessRequest): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

export function sendJson(res: ServerResponse, statusCode: number, data: Record<string, unknown>) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

export async function readJsonBody(req: ServerlessRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    try {
      const parsed = JSON.parse(req.body) as unknown;
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  if (Buffer.isBuffer(req.body)) {
    try {
      const parsed = JSON.parse(req.body.toString('utf8')) as unknown;
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }

  return await new Promise<Record<string, unknown>>((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    const maxBytes = 64 * 1024;

    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'utf8');
      totalBytes += buf.length;
      if (totalBytes <= maxBytes) {
        chunks.push(buf);
      }
    });
    req.on('end', () => {
      if (totalBytes === 0 || totalBytes > maxBytes) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
        resolve(parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}
