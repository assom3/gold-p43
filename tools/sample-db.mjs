import { DatabaseSync } from 'node:sqlite';
import { closeSync, mkdirSync, openSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { apiDir, databasePath, verify } from './sqlite.mjs';

if (process.env.NODE_ENV === 'production') throw Error('العينة مخصصة للتطوير');
const file = databasePath();
mkdirSync(dirname(file), { recursive: true });
closeSync(openSync(file, 'wx', 0o600));
const db = new DatabaseSync(file);
try {
  db.exec(readFileSync(resolve(apiDir,'prisma/sample.sql'), 'utf8'));
  verify(db);
  console.log('تم إنشاء قاعدة العرض', file);
} finally { db.close(); }
