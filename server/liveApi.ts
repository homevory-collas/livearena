import { Router } from 'express';
import type { Request, Response } from 'express';
import { store } from './db.js';
import { visitorCountry, isAllowed } from './geo.js';
import { tencentSignedHls, tencentConfigured } from './tencent.js';

const LIVE_API_BASE = process.env.LIVE_API_BASE || '';
const LIVE_API_KEY  = process.env.LIVE_API_KEY  || '';

async function forward(base: string, key: string, path: string, query: Record<string, unknown>, res: Response): Promise<void> {
  const url = new URL(base + path);
  Object.entries(query).forEach(([k, v]) => url.searchParams.set(k, String(v)));
  const headers: Record<string, string> = key ? { Authorization: `Bearer ${key}` } : {};
  try {
    const r = await fetch(url.toString(), { headers });
    res.status(r.status).json(await r.json());
  } catch (e) {
    res.status(502).json({ error: 'upstream error', detail: String(e) });
  }
}

const router = Router();

// 公开列表（仅已发布）/ public published list
router.get('/rooms', async (req: Request, res: Response) => {
  if (LIVE_API_BASE) return void forward(LIVE_API_BASE, LIVE_API_KEY, '/rooms', req.query, res);
  res.json({ rooms: store.rooms.published() });
});

// 单个房间：检查地理封锁 / single room with geo check
router.get('/room', async (req: Request, res: Response) => {
  if (LIVE_API_BASE) return void forward(LIVE_API_BASE, LIVE_API_KEY, '/room', req.query, res);
  const room = store.rooms.get(String(req.query.id || ''));
  if (!room) return void res.status(404).json({ error: 'not found' });
  const country = visitorCountry(req);
  if (!isAllowed(room, country)) return void res.status(451).json({ error: 'geo_blocked', country });
  // 若房间只填了 streamName 且配置了腾讯云，则现签发带签名的 .m3u8
  const out = { ...room };
  if (!out.streamUrl && room.streamName && tencentConfigured()) {
    out.streamUrl = tencentSignedHls(room.streamName);
  }
  res.json({ room: out });
});

export default router;
