import { Router } from 'express';
import type { Request, Response } from 'express';
import { THIRD_PARTY_NEWS } from './mkDt/news_testdb.js';
import { THIRD_PARTY_SCORES, THIRD_PARTY_STANDINGS } from './mkDt/mock_sportsDB.js';
import { MOCK_LIVE_ROOMS } from './mkDt/mockData_live.js';

const router = Router();

/* ---- 体育模拟数据 / mock sports data ---- */
router.get(['/SPORTS_API/scores', '/SPORTS_API/football-current-live'], (req: Request, res: Response) => {
  const league = String(req.query.league || 'hot');
  const data = (THIRD_PARTY_SCORES as Record<string, unknown>)[league] ?? THIRD_PARTY_SCORES.hot;
  res.json({ data });
});

router.get(['/SPORTS_API/standings', '/SPORTS_API/football-get-standing-all'], (req: Request, res: Response) => {
  const league = String(req.query.league || 'epl');
  const data = (THIRD_PARTY_STANDINGS as Record<string, unknown>)[league] ?? THIRD_PARTY_STANDINGS.epl;
  res.json({ data });
});

/* ---- 直播间模拟接口 / mock live API ---- */
router.get('/LIVE_API/v1/rooms', (req: Request, res: Response) => {
  const { category_key } = req.query;
  const rooms = category_key
    ? MOCK_LIVE_ROOMS.filter((r: any) => r.category_key === category_key)
    : MOCK_LIVE_ROOMS;
  res.json({ rooms });
});

router.get('/LIVE_API/v1/room', (req: Request, res: Response) => {
  const room = MOCK_LIVE_ROOMS.find((r: any) => r.id === req.query.id) ?? null;
  if (!room) return void res.status(404).json({ error: 'not_found' });
  res.json({ room });
});

/* ---- 资讯模拟数据 / mock news data ---- */
router.get('/news', (req: Request, res: Response) => {
  const { category } = req.query;
  const data = category
    ? THIRD_PARTY_NEWS.filter((n: any) => n.category === category)
    : THIRD_PARTY_NEWS;
  res.json({ data });
});

export default router;
