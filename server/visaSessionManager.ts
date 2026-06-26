import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dir = dirname(fileURLToPath(import.meta.url));
const visa_SESSIONS_DIR = join(__dir, '..', 'database', 'visaSessionsData');
mkdirSync(visa_SESSIONS_DIR, { recursive: true });

interface VisaData {
  email: string;
  token: string;
}

function load(token: string): VisaData | null {
  const file = join(visa_SESSIONS_DIR, `${token}.json`);
  try {
    return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) as VisaData : null;
  } catch { return null; }
}

function save(token: string, email: string): void {
  const file = join(visa_SESSIONS_DIR, `${token}.json`);
  writeFileSync(file, JSON.stringify({ email, token } as VisaData, null, 2));
}

export function getAllvisas(): VisaData[] {
  try {
    return readdirSync(visa_SESSIONS_DIR)
      .filter(f => f.endsWith('.json'))
      .flatMap(f => {
        try { return [JSON.parse(readFileSync(join(visa_SESSIONS_DIR, f), 'utf8')) as VisaData]; }
        catch { return []; }
      });
  } catch { return []; }
}

export const visa_sessionStore = {
  get:    (token: string): VisaData | null => load(token),
  set:    (token: string, email: string): void => save(token, email),
  delete: (token: string): void => {
    const file = join(visa_SESSIONS_DIR, `${token}.json`);
    try { unlinkSync(file); } catch {}
  },
};
