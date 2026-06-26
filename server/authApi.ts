/**
 * OAuth2 / OIDC-compatible auth endpoints
 *
 *  POST   /api/auth/register        — sign up (custom, not in spec)
 *  POST   /api/auth/verify          — OTP email verify (custom)
 *  POST   /api/auth/token           — OAuth2 token endpoint
 *                                      grant_type=password      → login
 *                                      grant_type=refresh_token → silent refresh
 *  GET    /api/auth/userinfo        — OIDC UserInfo (RFC 7662 alike)
 *  POST   /api/auth/revoke          — RFC 7009 token revocation (logout)
 */
import { Router } from 'express';
import type { Request, Response } from 'express';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { createRegInfo, RegInfo_find, updateRegInfo } from './regInfo.ts';
import { createPassportRecord } from './userPassport.ts';
import { visa_sessionStore } from './visaSessionManager.ts';
import { logEntry, logExit } from './loginLogger.ts';
import { sendEmail } from './mail.js';
import { signAccessToken, verifyAccessToken, ACCESS_TTL } from './jwt.ts';

const REQUIRE_VERIFY = String(process.env.REQUIRE_EMAIL_VERIFY || 'false') === 'true';

/* ---- helpers ---- */
const hashPw = (pw: string, salt = randomBytes(16).toString('hex')): string =>
  `${salt}:${scryptSync(pw, salt, 64).toString('hex')}`;

const verifyPw = (pw: string, stored: string): boolean => {
  const [s, h] = String(stored).split(':');
  const a = Buffer.from(h, 'hex');
  const b = scryptSync(pw, s, 64);
  return a.length === b.length && timingSafeEqual(a, b);
};

const validEmail = (e: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const sixDigit   = (): string => String(Math.floor(100000 + Math.random() * 900000));

/** Issue access_token (JWT) + refresh_token (opaque, stored in visa_sessionStore). */
function issueTokens(email: string, verified: boolean) {
  const access_token  = signAccessToken(email, verified);
  const refresh_token = randomBytes(32).toString('hex');
  visa_sessionStore.set(refresh_token, email);
  return {
    access_token,
    token_type:  'Bearer',
    expires_in:  ACCESS_TTL,
    refresh_token,
    scope: 'openid email',
  };
}

const router = Router();

/* ------------------------------------------------------------------ */
/* POST /api/auth/register                                             */
/* ------------------------------------------------------------------ */
router.post('/register', async (req: Request, res: Response) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const pw    = String(req.body?.password || '');
  if (!validEmail(email)) return void res.status(400).json({ error: 'invalid_request', error_description: 'invalid_email' });
  if (pw.length < 6)      return void res.status(400).json({ error: 'invalid_request', error_description: 'weak_password' });
  if (RegInfo_find(email)) return void res.status(409).json({ error: 'invalid_request', error_description: 'email_taken' });

  const code = sixDigit();
  createRegInfo({ email, pw: hashPw(pw), verified: false, verifyCode: code, createdAt: Date.now() });
  createPassportRecord(email);
  await sendEmail(email, 'LIVE ARENA 验证码 / Verification code', `Your code: ${code}`);

  if (!REQUIRE_VERIFY) {
    const tokens = issueTokens(email, false);
    logEntry(req, email, 'register-auto-login');
    return void res.json({ ...tokens, email, needVerify: false });
  }
  res.json({ email, needVerify: true });
});

/* ------------------------------------------------------------------ */
/* POST /api/auth/verify  — OTP confirmation                          */
/* ------------------------------------------------------------------ */
router.post('/verify', (req: Request, res: Response) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const code  = String(req.body?.code  || '');
  const u = RegInfo_find(email);
  if (!u) return void res.status(404).json({ error: 'invalid_request', error_description: 'no_user' });
  if (u.verified) {
    const tokens = issueTokens(email, true);
    logEntry(req, email, 'verify-already-verified');
    return void res.json({ ...tokens, email });
  }
  if (u.verifyCode !== code) return void res.status(400).json({ error: 'invalid_grant', error_description: 'bad_code' });
  updateRegInfo(email, { verified: true, verifyCode: null });
  const tokens = issueTokens(email, true);
  logEntry(req, email, 'email-verified');
  res.json({ ...tokens, email });
});

/* ------------------------------------------------------------------ */
/* POST /api/auth/token  — OAuth2 token endpoint                      */
/*   grant_type=password        email + password → tokens             */
/*   grant_type=refresh_token   refresh_token   → new access_token    */
/* ------------------------------------------------------------------ */
router.post('/token', (req: Request, res: Response) => {
  const grant = String(req.body?.grant_type || 'password');

  if (grant === 'refresh_token') {
    const rt = String(req.body?.refresh_token || '');
    const session = visa_sessionStore.get(rt);
    if (!session) return void res.status(401).json({ error: 'invalid_grant' });
    const u = RegInfo_find(session.email);
    const access_token = signAccessToken(session.email, u?.verified ?? false);
    return void res.json({ access_token, token_type: 'Bearer', expires_in: ACCESS_TTL, scope: 'openid email' });
  }

  // grant_type=password (also accepts grant_type omitted for convenience)
  const email = String(req.body?.email || req.body?.username || '').trim().toLowerCase();
  const pw    = String(req.body?.password || '');
  const u = RegInfo_find(email);
  if (!u || !verifyPw(pw, u.pw)) return void res.status(401).json({ error: 'invalid_client', error_description: 'bad_credentials' });
  if (REQUIRE_VERIFY && !u.verified) return void res.status(403).json({ error: 'invalid_grant', error_description: 'not_verified', email });
  const tokens = issueTokens(email, u.verified);
  logEntry(req, email, 'login');
  res.json({ ...tokens, email });
});

/* ------------------------------------------------------------------ */
/* GET /api/auth/userinfo  — OIDC UserInfo endpoint                   */
/* ------------------------------------------------------------------ */
router.get('/userinfo', (req: Request, res: Response) => {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  const payload = verifyAccessToken(token);
  if (!payload) return void res.status(401).json({ error: 'invalid_token' });
  res.json({ sub: payload.sub, email: payload.email, email_verified: payload.email_verified });
});

/* ------------------------------------------------------------------ */
/* POST /api/auth/introspect  — RFC 7662 token introspection          */
/* Accepts access_token (JWT) or refresh_token (opaque).              */
/* Always returns 200; inactive/unknown tokens → { active: false }.   */
/* ------------------------------------------------------------------ */
router.post('/introspect', (req: Request, res: Response) => {
  const token = String(req.body?.token || '');
  const hint  = String(req.body?.token_type_hint || '');

  // Try access_token (JWT) unless caller hints refresh_token
  if (hint !== 'refresh_token') {
    const payload = verifyAccessToken(token);
    if (payload) {
      return void res.json({
        active:          true,
        token_type:      'Bearer',
        scope:           'openid email',
        sub:             payload.sub,
        email:           payload.email,
        email_verified:  payload.email_verified,
        iss:             payload.iss,
        aud:             payload.aud,
        iat:             payload.iat,
        exp:             payload.exp,
        jti:             payload.jti,
      });
    }
  }

  // Try refresh_token (opaque, stored in visaSessionManager)
  const session = visa_sessionStore.get(token);
  if (session) {
    const u = RegInfo_find(session.email);
    return void res.json({
      active:          true,
      token_type:      'refresh_token',
      scope:           'openid email',
      sub:             session.email,
      email:           session.email,
      email_verified:  u?.verified ?? false,
    });
  }

  // RFC 7662 §2.2: unknown or expired token → active: false (never 401)
  res.json({ active: false });
});

/* ------------------------------------------------------------------ */
/* POST /api/auth/revoke  — RFC 7009 token revocation (logout)        */
/* Revokes the refresh_token; access_token expires naturally (15 min). */
/* ------------------------------------------------------------------ */
router.post('/revoke', (req: Request, res: Response) => {
  const token = String(req.body?.token || (req.headers.authorization || '').replace(/^Bearer /, ''));
  const session = visa_sessionStore.get(token);
  if (session?.email) logExit(req, session.email, 'logout');
  visa_sessionStore.delete(token);
  // RFC 7009 §2.2: always 200 even if token was already invalid
  res.json({ ok: true });
});

export default router;
