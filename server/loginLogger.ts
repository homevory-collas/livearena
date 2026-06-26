/**
 * 登录/登出日志记录器
 * 每次登录 (ENTRY) 或登出 (EXIT) 写一个 JSON 文件到 database/loginlogoutLog/
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Request } from 'express';

const __dir = dirname(fileURLToPath(import.meta.url));
const LOG_DIR = join(__dir, '..', 'database', 'loginlogoutLog');

// ── 类型定义 ────────────────────────────────────────────
type Direction = 'ENTRY' | 'EXIT';

interface EntryExitRecord {
  type: 'EntryExitRecord';
  record_id: string;
  person_id: string;
  direction: Direction;
  ip: string;
  country_code: string;
  checkpoint_id: string;
  checkpoint_name: string;
  transport_type: 'web';
  transport_no: 'web';
  entry_time: string;
  exit_time: string;
  operator_id: 'sys';
  inspection_result: 'ok';
  remarks: string;
}

// ── 工具函数 ────────────────────────────────────────────

/** 格式化时间为文件名，精确到毫秒：20260625_153045_123 */
function tsFilename(): string {
  const d = new Date();
  const p2 = (n: number) => String(n).padStart(2, '0');
  const p3 = (n: number) => String(n).padStart(3, '0');
  return `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}_${p3(d.getMilliseconds())}`;
}

function getIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (fwd) return String(fwd).split(',')[0].trim();
  return req.socket?.remoteAddress ?? req.ip ?? '';
}

function getCountry(req: Request): string {
  return (
    (req.headers['cf-ipcountry'] as string) ||
    (req.headers['x-country'] as string) ||
    (req.headers['x-geo-country'] as string) ||
    ''
  );
}

function getCity(req: Request): string {
  return (
    (req.headers['cf-ipcity'] as string) ||
    (req.headers['x-city'] as string) ||
    ''
  );
}

// ── 写文件 ───────────────────────────────────────────────

function writeLog(record: EntryExitRecord): void {
  try {
    mkdirSync(LOG_DIR, { recursive: true });
    const filename = `${record.record_id}.json`;
    writeFileSync(join(LOG_DIR, filename), JSON.stringify(record, null, 2), 'utf8');
  } catch (e) {
    console.error('[loginLogger] write failed:', e);
  }
}

// ── 公开接口 ─────────────────────────────────────────────

export function logEntry(req: Request, email: string, remarks = ''): void {
  const id = tsFilename();
  const city = getCity(req);
  writeLog({
    type: 'EntryExitRecord',
    record_id: id,
    person_id: email,
    direction: 'ENTRY',
    ip: getIp(req),
    country_code: getCountry(req),
    checkpoint_id: city,
    checkpoint_name: city,
    transport_type: 'web',
    transport_no: 'web',
    entry_time: new Date().toISOString(),
    exit_time: '',
    operator_id: 'sys',
    inspection_result: 'ok',
    remarks,
  });
}

export function logExit(req: Request, email: string, remarks = ''): void {
  const id = tsFilename();
  const city = getCity(req);
  writeLog({
    type: 'EntryExitRecord',
    record_id: id,
    person_id: email,
    direction: 'EXIT',
    ip: getIp(req),
    country_code: getCountry(req),
    checkpoint_id: city,
    checkpoint_name: city,
    transport_type: 'web',
    transport_no: 'web',
    entry_time: '',
    exit_time: new Date().toISOString(),
    operator_id: 'sys',
    inspection_result: 'ok',
    remarks,
  });
}
