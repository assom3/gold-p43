import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { databasePath, snapshot, verify } from './sqlite.mjs';

const dir = mkdtempSync(join(tmpdir(), 'p43-lock-'));
const file = join(dir, 'test.sqlite');
try {
  await snapshot(databasePath(), file);
  const first = new DatabaseSync(file);
  const second = new DatabaseSync(file);
  const read = db => db.prepare('SELECT id, quantity FROM Item ORDER BY id').all();
  const before = read(first);
  first.exec('BEGIN IMMEDIATE; UPDATE Item SET quantity=quantity+1');
  assert.throws(() => second.exec('BEGIN IMMEDIATE'), /locked/);
  assert.deepEqual(read(second), before);
  first.close();
  second.exec('BEGIN IMMEDIATE; COMMIT');
  assert.deepEqual(read(second), before);
  second.close();
  const reopened = new DatabaseSync(file);
  verify(reopened);
  assert.deepEqual(read(reopened), before);
  reopened.close();
  console.log('PASS: write lock, isolated reads, rollback and reopen');
} finally { rmSync(dir, {recursive: true}); }
