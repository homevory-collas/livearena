/**
 * 前端账号助手 / Frontend auth helper.
 * OAuth2 / OIDC-aware: stores JWT access_token + opaque refresh_token.
 * Access token (15 min JWT) → Authorization header.
 * Refresh token (7 days)   → silent re-issue via POST /auth/token.
 */
import { CONFIG } from './config.js';

const BASE = CONFIG.API_BASE.replace(/\/$/, '');
const K_TOKEN   = 'la_token';
const K_REFRESH = 'la_refresh';
const K_EMAIL   = 'la_email';

function _save({ access_token, refresh_token, email } = {}) {
  if (access_token)  localStorage.setItem(K_TOKEN,   access_token);
  if (refresh_token) localStorage.setItem(K_REFRESH, refresh_token);
  if (email)         localStorage.setItem(K_EMAIL,   email);
}

export const auth = {
  token:      () => localStorage.getItem(K_TOKEN)   || '',
  refresh:    () => localStorage.getItem(K_REFRESH) || '',
  email:      () => localStorage.getItem(K_EMAIL)   || '',
  isLoggedIn: () => !!localStorage.getItem(K_TOKEN),
  clear: () => {
    [K_TOKEN, K_REFRESH, K_EMAIL].forEach(k => localStorage.removeItem(k));
  },

  /* POST /api/auth/register */
  async register(email, password) {
    const r = await fetch(`${BASE}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error_description || data.error || 'register_failed');
    if (data.needVerify) return { needVerify: true, email: data.email };
    _save(data);
    return data;
  },

  /* POST /api/auth/verify */
  async verify(email, code) {
    const r = await fetch(`${BASE}/auth/verify`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code }),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error_description || data.error || 'verify_failed');
    _save(data);
    return data;
  },

  //login
  /* POST /api/auth/token  (grant_type=password) */
  async token(email, password) {
    const r = await fetch(`${BASE}/auth/token`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ grant_type: 'password', email, password }),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error_description || data.error || 'login_failed');
    _save(data);
    return data;
  },

  /* POST /api/auth/token  (grant_type=refresh_token) — silent re-issue */
  async _refresh() {
    const rt = auth.refresh();
    if (!rt) return false;
    try {
      const r = await fetch(`${BASE}/auth/token`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ grant_type: 'refresh_token', refresh_token: rt }),
      });
      if (!r.ok) { auth.clear(); return false; }
      const data = await r.json();
      localStorage.setItem(K_TOKEN, data.access_token);
      return true;
    } catch { return false; }
  },

  /* GET /api/auth/userinfo  — OIDC UserInfo */
  async userinfo() {
    if (!auth.isLoggedIn()) return null;
    try {
      const r = await fetch(`${BASE}/auth/userinfo`, {
        headers: { Authorization: `Bearer ${auth.token()}` },
      });
      if (r.status === 401) {
        // access token expired → try silent refresh once
        if (await auth._refresh()) {
          const r2 = await fetch(`${BASE}/auth/userinfo`, {
            headers: { Authorization: `Bearer ${auth.token()}` },
          });
          if (!r2.ok) { auth.clear(); return null; }
          return await r2.json();
        }
        auth.clear(); return null;
      }
      if (!r.ok) return null;
      return await r.json();  // { sub, email, email_verified }
    } catch { return null; }
  },



  //logout
  /* POST /api/auth/revoke  — RFC 7009 (logout) */
  async revoke() {
    const rt = auth.refresh();
    try {
      await fetch(`${BASE}/auth/revoke`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: rt, token_type_hint: 'refresh_token' }),
      });
    } catch {}
    auth.clear();
  },
};
