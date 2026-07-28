#!/usr/bin/env bash
# Garage ERP — install / build / migrate / boot.
# Safe to run for the first deploy AND for subsequent updates.
#
#   bash deploy/deploy.sh                # install + build + migrate + reload
#   SEED=1 bash deploy/deploy.sh         # also run prisma seed (first time only)
#
# Prereqs: setup-droplet.sh has run, .env exists, you're in /var/apps/garage-erp.

set -euo pipefail

APP_DIR="/var/apps/garage-erp"
cd "$APP_DIR"

if [[ ! -f .env ]]; then
  echo "✗ .env missing. Copy deploy/env.production.template → .env and edit it first."
  exit 1
fi

echo "▶ Pulling latest code (skipped if not a git checkout)…"
if [[ -d .git ]]; then git pull --ff-only; fi

echo "▶ Installing deps…"
npm install --omit=dev=false

echo "▶ Generating Prisma client…"
npm --workspace apps/api run prisma:generate

echo "▶ Applying migrations (idempotent)…"
npm run db:deploy

if [[ "${SEED:-0}" == "1" ]]; then
  echo "▶ Seeding default data (admin/dept/statuses/COA)…"
  npm run db:seed
fi

echo "▶ Building API + Web (NEXT_PUBLIC_API_URL is baked here)…"
npm run build

mkdir -p /var/log/garage-erp uploads

if pm2 list | grep -qE 'garage-(api|web)'; then
  echo "▶ Reloading PM2 processes (zero-downtime)…"
  pm2 reload ecosystem.config.cjs --update-env
else
  echo "▶ Starting PM2 processes…"
  pm2 start ecosystem.config.cjs
  pm2 save
  echo "ℹ Run the command printed by the next line to enable PM2 on boot:"
  pm2 startup systemd -u root --hp /root || true
fi

pm2 save
pm2 status
echo "✓ Deploy complete. https://khathalsahala.duckdns.org"
