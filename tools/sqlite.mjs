export { verify, snapshot } from '../apps/api/src/lib/sqlite.mjs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';

export const apiDir = fileURLToPath(new URL('../apps/api/', import.meta.url));
config({ path: resolve(apiDir, '.env'), quiet: true });

export function databasePath(url = process.env.DATABASE_URL) {
  if (!url?.startsWith('file:') || !url.slice(5).split('?')[0]) throw Error('اضبط DATABASE_URL على ملف SQLite');
  return resolve(apiDir, 'prisma', url.slice(5).split('?')[0]);
}
