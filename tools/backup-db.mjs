import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { apiDir, databasePath, snapshot } from './sqlite.mjs';

const dir = process.env.BACKUP_DIR ? resolve(apiDir, process.env.BACKUP_DIR) : resolve(apiDir, '../../backups');
mkdirSync(dir, { recursive: true, mode: 0o700 });
const file = resolve(dir, 'manual-' + Date.now() + '.sqlite');
await snapshot(databasePath(), file);
console.log(file);
