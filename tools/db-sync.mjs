import { closeSync, existsSync, mkdirSync, openSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { apiDir, databasePath, snapshot } from './sqlite.mjs';

const file = databasePath();
const require = createRequire(resolve(apiDir, 'package.json'));
const fresh = !existsSync(file) || statSync(file).size === 0;
if (fresh) {
  mkdirSync(dirname(file), {recursive: true});
  closeSync(openSync(file, 'a', 0o600));
} else {
  const db = new DatabaseSync(file, {readOnly: true});
  try {
    const applied = db.prepare('SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL').all();
    const migrations = readdirSync(resolve(apiDir, 'prisma/migrations'), {withFileTypes: true});
    if (migrations.some(m => m.isDirectory() && !applied.some(row => row.migration_name === m.name))) {
      const copy = file + '.before-' + Date.now() + '.sqlite';
      await snapshot(file, copy);
      console.log('نسخة قبل التحديث', copy);
    }
  } finally { db.close(); }
}
const run = (cli,...args) => execFileSync(process.execPath, [require.resolve(cli), ...args], {cwd:apiDir, stdio:'inherit'});
run('prisma/build/index.js', 'migrate', 'deploy');
if (fresh && process.argv.includes('--seed')) run('tsx/cli', 'prisma/seed.ts');
