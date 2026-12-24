import { DatabaseSync, backup } from 'node:sqlite';
import { existsSync, chmodSync } from 'node:fs';

export function verify(db) {
  if (db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok') throw Error('ملف غير سليم');
  if (db.prepare('PRAGMA foreign_key_check').get()) throw Error('علاقة غير صالحة');
  const tables = db.prepare("SELECT name FROM sqlite_schema WHERE type='table'").all().map(row => row.name);
  for (const table of ['User','Session','Item','SetComponent','PriceUpdate','Sale','SaleItem','Stocktake',
    'StocktakeLine','Setting','Lookup','AuditLog','Sequence','BackupSetting','BackupRun','FxRate','FxRateHistory','FxSync']) {
    if (!tables.includes(table)) throw Error('جدول مفقود ' + table);
  }
}

export async function snapshot(source, target) {
  if (existsSync(target)) throw Error('ملف الوجهة موجود');
  const db = new DatabaseSync(source, { readOnly: true });
  try {
    verify(db);
    await backup(db, target);
    chmodSync(target, 0o600);
    const copy = new DatabaseSync(target, { readOnly: true });
    try { verify(copy); } finally { copy.close(); }
  } finally {
    db.close();
  }
}
