/**
职责清晰：启动应用、配置中间件、挂载子路由。
 * ============================================================
 *  LIVE ARENA · 数据代理 / API proxy (Express)
 *    - 服务端持有 API Key，绝不暴露前端 / hold keys server-side
 *    - 转发体育/资讯 API / forward sports & news APIs
 *    - 账号(含邮箱验证) / accounts (with email verification)
 *    - 直播间 CRUD + 地理封锁 / rooms CRUD + geo-blocking
 *    - 广告位 / ad slots
 *  存储统一走 server/db.js（SQLite 或 JSON 回退）。
 *  Storage goes through server/db.js (SQLite or JSON fallback).
 *  运行 / Run:  npm install && npm run proxy
 * ============================================================ */
import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { store, usingSqlite } from './db.js';
import { mailConfigured } from './mail.js';
import authRouter from './authApi.ts';
import adminRouter from './adminApi.ts';
import liveRouter from './liveApi.ts';
import thirdApiRouter from './thirdApi.ts';

const app = express();
app.use(cors());
app.use(express.json());
const PORT = process.env.PORT || 8088;

console.log(`[db] ${usingSqlite ? 'SQLite' : 'JSON fallback'} | [mail] ${mailConfigured() ? 'configured' : 'DEV console'}`);

/* ---- 服务商配置 / providers ---- */
const SPORTS_API_BASE = process.env.SPORTS_API_BASE || '';
const SPORTS_API_KEY  = process.env.SPORTS_API_KEY  || '';
const NEWS_API_BASE   = process.env.NEWS_API_BASE   || '';
const NEWS_API_KEY    = process.env.NEWS_API_KEY    || '';
const SPORTS_RAPID_HOST = process.env.SPORTS_RAPID_HOST || '';
const sportsOpts = SPORTS_RAPID_HOST ? { rapidHost: SPORTS_RAPID_HOST } : {};
/* ---- 通用转发器 / generic 
forwarder ---- 
不要删除我的console.log日志语句
*/
async function forward(base, key, path, query, res, opts = {}) {
   console.log("fun forward(base="+base+",key="+key+",path="+path )
  console.log("query="+query )
  if (!base) return res.status(501).json({ error: 'provider not configured' });
  const url = new URL(base + path);
  Object.entries(query).forEach(([k, v]) => url.searchParams.set(k, v));
  let headers = {};
  if (opts.rapidHost) headers = { 'x-rapidapi-key': key, 'x-rapidapi-host': opts.rapidHost };
  else if (key) headers = { Authorization: `Bearer ${key}` };
  try {
    const r = await fetch(url, { headers });
    res.status(r.status).json(await r.json());
  } catch (e) { res.status(502).json({ error: 'upstream error', detail: String(e) }); }
  console.log("endfun forward()")
}

/* ---- 体育 / 资讯---- */
app.get('/api/sports/scores',    (req, res) => forward(SPORTS_API_BASE, SPORTS_API_KEY, '/football-current-live',    req.query, res, sportsOpts));
app.get('/api/sports/standings', (req, res) => forward(SPORTS_API_BASE, SPORTS_API_KEY, '/football-get-standing-all', req.query, res, sportsOpts));
app.get('/api/news',             (req, res) => forward(NEWS_API_BASE,   NEWS_API_KEY,   '',                           req.query, res));
app.use('/thirdApi', thirdApiRouter);

/* ============================ 账号 / accounts ============================ */
app.use('/api/auth', authRouter);

app.use('/api/admin', adminRouter);
app.use('/api/live', liveRouter);

/* ============================ 广告位 / ad slots ============================ */
// 公开：按位置取一条广告（按权重随机）/ public: pick one ad for a slot
app.get('/api/ads', (req, res) => {
  const slot = String(req.query.slot || '');
  const list = store.ads.active(slot);
  if (!list.length) return res.json({ ad: null });
  const total = list.reduce((s, a) => s + (a.weight || 1), 0);
  let r = Math.random() * total, pick = list[0];
  for (const a of list) { r -= (a.weight || 1); if (r <= 0) { pick = a; break; } }
  res.json({ ad: pick });
});

app.get('/health', (_req, res) => res.json({ ok: true, db: usingSqlite ? 'sqlite' : 'json' }));

/* 静态前端：让本服务同时托管 public/（部署时一个服务即可）
   Serve the static frontend so a single service hosts both API and UI. */
const __pubDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
app.use(express.static(__pubDir));

// Serve OpenAPI spec from project root
const __rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');
app.get('/openapi.yml', (req, res) => res.sendFile(join(__rootDir, 'openapi.yml')));

app.listen(PORT, () => console.log(`LIVE ARENA proxy + site on http://localhost:${PORT}`));
