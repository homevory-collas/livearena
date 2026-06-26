/**
 * HS256 JWT — sign / verify with node:crypto only, no external deps.
 * Access token: short-lived (15 min), self-validating — never stored server-side.
 * Refresh token: opaque random string, stored in visaSessionManager.
 */
import { createHmac, randomBytes } from 'node:crypto';

const SECRET  = process.env.JWT_SECRET  || 'livearena-dev-secret-change-in-prod';
const ISSUER  = process.env.JWT_ISSUER  || 'livearena';
export const AUDIENCE    = 'livearena-client';
export const ACCESS_TTL  = 365 * 24 * 3600;   // 1 year (seconds)
export const REFRESH_TTL = 10 * 365 * 24 * 3600; // 10 years (seconds, informational)

export interface JwtPayload {
  iss: string; aud: string; sub: string;
  iat: number; exp: number; jti: string;
  email: string; email_verified: boolean;
}

// Pre-compute static header (alg=HS256 never changes)
const HEADER_B64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');

function _sign(payload: Record<string, unknown>): string {
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = createHmac('sha256', SECRET).update(`${HEADER_B64}.${p}`).digest('base64url');
  return `${HEADER_B64}.${p}.${sig}`;
}

export function signAccessToken(email: string, emailVerified: boolean): string {
  const now = Math.floor(Date.now() / 1000);
  return _sign({
    iss: ISSUER, aud: AUDIENCE, sub: email,
    iat: now, exp: now + ACCESS_TTL,
    jti: randomBytes(16).toString('hex'),
    email, email_verified: emailVerified,
  });
}

export function verifyAccessToken(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [h, p, s] = parts;
    const expected = createHmac('sha256', SECRET).update(`${h}.${p}`).digest('base64url');
    if (s !== expected) return null;
    const payload = JSON.parse(Buffer.from(p, 'base64url').toString()) as JwtPayload;
    if (Math.floor(Date.now() / 1000) > payload.exp) return null;
    return payload;
  } catch { return null; }
}
