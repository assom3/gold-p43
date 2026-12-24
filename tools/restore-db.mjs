import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { apiDir, databasePath, snapshot, verify } from './sqlite.mjs';

const [source, confirm] = process.argv.slice(2);
if (!source || !existsSync(source)) throw Error('حدّد ملف النسخة بعد --');
const file = databasePath();
if (resolve(source) === file) throw Error('اختر نسخة منفصلة');
if (existsSync(file) && confirm !== '--confirm') throw Error('أوقف الخادم وأضف --confirm للاستبدال');
function checkStopped() {
  if (['-wal','-shm','-journal'].some(ext => existsSync(file + ext))) throw Error('أغلق اتصالات القاعدة أولاً');
}
checkStopped();
mkdirSync(dirname(file), { recursive: true });
const temp = file + '.' + process.pid + '.partial';
try {
  await snapshot(source, temp);
  const db = new DatabaseSync(temp);
  const schema = new DatabaseSync(':memory:');
  try {
    schema.exec(readFileSync(resolve(apiDir, 'prisma/migrations/20261214000000_sqlite/migration.sql'), 'utf8'));
    const sql = "SELECT sql FROM sqlite_schema WHERE type IN ('table','index') AND tbl_name NOT GLOB '_*' AND sql IS NOT NULL ORDER BY name";
    if (JSON.stringify(db.prepare(sql).all()) !== JSON.stringify(schema.prepare(sql).all())) {
      throw Error('مخطط النسخة لا يطابق إصدار النظام');
    }
    // النسخة الآلية تلتقط سجلها قبل اكتمال الكتابة.
    db.prepare("UPDATE BackupRun SET status='FAILED', finishedAt=?, error=? WHERE status='RUNNING'")
      .run(Date.now(), 'سجل غير مكتمل عند أخذ النسخة');
    verify(db);
  } finally {
    schema.close();
    db.close();
  }
  if (existsSync(file)) {
    const safety = file + '.before-' + Date.now() + '.sqlite';
    await snapshot(file, safety);
    console.log('نسخة الأمان', safety);
  }
  checkStopped();
  renameSync(temp, file);
  console.log('تم الاسترجاع', file);
} finally {
  if (existsSync(temp)) unlinkSync(temp);
}
