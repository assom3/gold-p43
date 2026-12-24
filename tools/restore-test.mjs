import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { databasePath, snapshot, verify } from './sqlite.mjs';

const dir = mkdtempSync(join(tmpdir(), 'p43-restore-'));
const dest = join(dir, 'target.sqlite');
const source = join(dir, 'backup.sqlite');
function run(script, ...args) {
  return execFileSync(process.execPath, ['tools/'+script+'.mjs', ...args], {
    env: {...process.env, DATABASE_URL: 'file:'+dest, BACKUP_DIR: dir}, stdio: 'pipe', encoding: 'utf8',
  }).trim();
}
function rows(path) {
  const db = new DatabaseSync(path, {readOnly:true});
  try {
    verify(db);
    return ['Sale','SaleItem','Item','PriceUpdate','Sequence','FxRate'].map(name =>
      db.prepare('SELECT * FROM "'+name+'" ORDER BY rowid').all());
  } finally { db.close(); }
}
try {
  await snapshot(databasePath(), source);
  const expected = rows(source);
  run('restore-db', source);
  assert.deepEqual(rows(dest), expected);
  const manual = run('backup-db');
  assert.deepEqual(rows(manual), expected);
  const db = new DatabaseSync(dest);
  db.exec('UPDATE Item SET quantity=quantity+1');
  db.close();
  const changed = rows(dest);
  assert.throws(() => run('restore-db', manual));
  const bad = join(dir, 'bad.sqlite');
  writeFileSync(bad, 'invalid database');
  assert.throws(() => run('restore-db', bad, '--confirm'));
  assert.deepEqual(rows(dest), changed);
  run('restore-db', manual, '--confirm');
  assert.deepEqual(rows(dest), expected);
  const safety = readdirSync(dir).filter(f => f.includes('.before-'));
  assert.equal(safety.length, 1);
  assert.deepEqual(rows(join(dir, safety[0])), changed);
  console.log('PASS: restore, backup, overwrite guard, invalid file, unchanged target, replacement, safety file and data');
} finally { rmSync(dir, { recursive: true }); }
