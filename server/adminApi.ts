import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { readFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { store } from './db.js';
import { dbJson } from './dbjson.ts';
import { logAudit } from './auditLogger.ts';
import { getAllvisas } from './visaSessionManager.ts';

const __dir = dirname(fileURLToPath(import.meta.url));
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'change-me-admin-token';

/* ---- 鉴权中间件 ---- */
function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if ((req.headers.authorization || '') === `Bearer ${ADMIN_TOKEN}`) return next();
  res.status(401).json({ error: 'unauthorized' });
}

/* ---- 读日志目录 ---- */
function readLogDir(dir: string): unknown[] {
  mkdirSync(dir, { recursive: true });
  return readdirSync(dir)
    .filter(f => f.endsWith('.json'))
    .sort()
    .reverse()
    .slice(0, 300)
    .flatMap(f => {
      try { return [JSON.parse(readFileSync(join(dir, f), 'utf8'))]; }
      catch { return []; }
    });
}

const router = Router();

/* ============================ 直播间 / rooms ============================ */
router.get('/rooms', requireAdmin, (req: Request, res: Response) => {
  logAudit(req, '查询', 'rooms');
  res.json({ rooms: store.rooms.all() });
});

router.post('/setRoom', requireAdmin, (req: Request, res: Response) => {
  const b = req.body || {};
  const room = {
    id:          b.id || 'room-' + Date.now().toString(36),
    title:       b.title       || 'Untitled',
    category:    b.category    || '',
    categoryKey: b.categoryKey || 'esport',
    streamer:    b.streamer    || '',
    streamUrl:   b.streamUrl   || '',
    cover:       b.cover       || '',
    streamName:  b.streamName  || '',
    viewers:     Number(b.viewers || 0),
    published:   b.published !== false,
    geoAllow:    Array.isArray(b.geoAllow)
      ? b.geoAllow.map((c: unknown) => String(c).toUpperCase())
      : [],
  };
  store.rooms.put(room);
  logAudit(req, '修改', room.id);
  res.json({ room });
});

router.delete('/rooms/:id', requireAdmin, (req: Request, res: Response) => {
  logAudit(req, '删除', req.params.id);
  store.rooms.remove(req.params.id);
  res.json({ ok: true });
});

/* ============================ 广告位 / ads ============================ */
router.get('/ads', requireAdmin, (req: Request, res: Response) => {
  logAudit(req, '查询', 'ads');
  res.json({ ads: dbJson.all('ads') });
});

router.post('/setAd', requireAdmin, (req: Request, res: Response) => {
  const b = req.body || {};
  const ad = {
    id:     b.id || 'ad-' + Date.now().toString(36),
    slot:   b.slot   || 'home_top',
    type:   b.type   || 'image',
    image:  b.image  || '',
    link:   b.link   || '',
    html:   b.html   || '',
    weight: Number(b.weight || 1),
    active: b.active !== false,
  };
  dbJson.put(ad, 'ads');
  logAudit(req, '修改', ad.id);
  res.json({ ad });
});

router.delete('/ads/:id', requireAdmin, (req: Request, res: Response) => {
  logAudit(req, '删除', req.params.id);
  dbJson.remove(req.params.id, 'ads');
  res.json({ ok: true });
});

/* ============================ 日志 / logs ============================ */
router.get('/auditlogs', requireAdmin, (req: Request, res: Response) => {
  logAudit(req, '查询', 'auditlogs');
  res.json({ logs: readLogDir(join(__dir, '..', 'database', 'AuditLog')) });
});

router.get('/loginlogs', requireAdmin, (req: Request, res: Response) => {
  logAudit(req, '查询', 'loginlogs');
  res.json({ logs: readLogDir(join(__dir, '..', 'database', 'loginlogoutLog')) });
});

/* ============================ 用户列表 / users ============================ */
router.get('/users', requireAdmin, (req: Request, res: Response) => {
  logAudit(req, '查询', 'users');
  const activeEmails = new Set(getAllvisas().map(s => s.email).filter(Boolean));
  const allUsers = (readLogDir(join(__dir, '..', 'database', 'reginfos')) as Record<string, unknown>[])
    .map(({ pw: _pw, verifyCode: _vc, ...u }) => ({
      ...u,
      verified: !!u['verified'],
      online:   activeEmails.has(u['email'] as string),
    }));
  res.json({ users: allUsers, onlineCount: activeEmails.size, total: allUsers.length });
});

export default router;
