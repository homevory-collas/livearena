import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dir = dirname(fileURLToPath(import.meta.url));
const REGINFOS_DIR = join(__dir, '..', 'database', 'reginfos');

interface RegInfo {
  email: string;
  pw: string;
  verified: boolean;
  verifyCode: string;
  createdAt: number;
}

export function RegInfo_find(email: string): RegInfo | null {
  const file = join(REGINFOS_DIR, `${email}.json`);
  if (!existsSync(file)) return null;
  try { return JSON.parse(readFileSync(file, 'utf8')) as RegInfo; } catch { return null; }
}

export function updateRegInfo(email: string, patch: Partial<RegInfo>): void {
  const file = join(REGINFOS_DIR, `${email}.json`);
  if (!existsSync(file)) return;
  try {
    const current = JSON.parse(readFileSync(file, 'utf8')) as RegInfo;
    writeFileSync(file, JSON.stringify({ ...current, ...patch }, null, 2), 'utf8');
  } catch {}
}

export function createRegInfo(user: RegInfo): void {
  mkdirSync(REGINFOS_DIR, { recursive: true });
  writeFileSync(
    join(REGINFOS_DIR, `${user.email}.json`),
    JSON.stringify(user, null, 2),
    'utf8'
  );
}
