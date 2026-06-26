/**
 * 后台管理审计日志记录器
 * 每次管理员操作写一个 JSON 文件到 database/AuditLog/
 * 文件名：20260625_040726_669+0700.json（精确到毫秒，含时区）
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Request } from 'express';

const __dir = dirname(fileURLToPath(import.meta.url));
const LOG_DIR = join(__dir, '..', 'database', 'AuditLog');

// ── 类型定义 ────────────────────────────────────────────

type Operation = '查询' | '修改' | '删除' | '登录' | '登出';

interface AuditRecord {
  log_id: string;
  operator_id: string;
  operation: Operation;
  target_person_id: string;
  ip_address: string;
  operation_time: string;
}

// ── 工具函数 ────────────────────────────────────────────

/**
 * 生成文件名，格式：20260625_040726_669+0700
 * 使用本地时间 + 实际时区偏移
 */
function tsFilename(): string {
  const d = new Date();
  const p2 = (n: number) => String(n).padStart(2, '0');
  const p3 = (n: number) => String(n).padStart(3, '0');

  // 时区偏移，getTimezoneOffset 返回 UTC-local（分钟），取反得 local-UTC
  const offsetMin = -d.getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '-';
  const absMin = Math.abs(offsetMin);
  const tz = `${sign}${p2(Math.floor(absMin / 60))}${p2(absMin % 60)}`;

  return (
    `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}` +
    `_${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}` +
    `_${p3(d.getMilliseconds())}${tz}`
  );
}

function getIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (fwd) return String(fwd).split(',')[0].trim();
  return req.socket?.remoteAddress ?? req.ip ?? '';
}

// ── 写文件 ───────────────────────────────────────────────

function writeLog(record: AuditRecord): void {
  try {
    mkdirSync(LOG_DIR, { recursive: true });
    const filename = `${record.log_id}.json`;
    writeFileSync(join(LOG_DIR, filename), JSON.stringify(record, null, 2), 'utf8');
  } catch (e) {
    console.error('[auditLogger] write failed:', e);
  }
}

// ── 公开接口 ─────────────────────────────────────────────

/**
 * @param req         Express 请求对象（用于取 IP）
 * @param operation   操作类型：查询 / 修改 / 删除 / 登录 / 登出
 * @param target      被操作对象 ID（房间 id、广告 id、用户 email 等）
 * @param operatorId  操作员标识，默认 'admin'
 */
export function logAudit(
  req: Request,
  operation: Operation,
  target = '',
  operatorId = 'admin',
): void {
  const id = tsFilename();
  writeLog({
    log_id: `${id}.json`,
    operator_id: operatorId,
    operation,
    target_person_id: target,
    ip_address: getIp(req),
    operation_time: new Date().toISOString(),
  });
}
