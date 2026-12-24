#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [ ! -f apps/api/.env ]; then
  secret="$(node -p 'require("node:crypto").randomBytes(48).toString("hex")')"
  sed "s/^SESSION_SECRET=.*/SESSION_SECRET=$secret/" apps/api/.env.example > apps/api/.env
fi
npm run db:generate
node tools/db-sync.mjs --seed
