import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dir = dirname(fileURLToPath(import.meta.url));
const DB_DIR = join(__dir, '..', 'database');

export const dbJson = {
  all: (collectName: string) => {
    const dir = join(DB_DIR, collectName);
    try {
      mkdirSync(dir, { recursive: true });
      return readdirSync(dir)
        .filter(f => f.endsWith('.json'))
        .flatMap(f => {
          try { return [JSON.parse(readFileSync(join(dir, f), 'utf8'))]; }
          catch { return []; }
        });
    } catch { return []; }
  },
  published: (collectName: string) => {
    const dir = join(DB_DIR, collectName);
    try {
      mkdirSync(dir, { recursive: true });
      return readdirSync(dir)
        .filter(f => f.endsWith('.json'))
        .flatMap(f => {
          try { return [JSON.parse(readFileSync(join(dir, f), 'utf8'))]; }
          catch { return []; }
        })
        .filter((r: Record<string, unknown>) => r['published'] !== false);
    } catch { return []; }
  },
  get: (id: string, collectName: string) => {
    const file = join(DB_DIR, collectName, `${id}.json`);
    try { return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null; } catch { return null; }
  },
  put: (r: Record<string, unknown>, collectName: string) => {
    const dir = join(DB_DIR, collectName);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${r['id']}.json`), JSON.stringify(r, null, 2));
  },
  remove: (id: string, collectName: string) => {
    const file = join(DB_DIR, collectName, `${id}.json`);
    try { unlinkSync(file); } catch {}
  },
};
