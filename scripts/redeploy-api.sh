#!/usr/bin/env bash
# Redeploy the garage-erp API with the new PDF endpoints.
# Run as root.
set -euo pipefail

API_DIR=/var/apps/garage-erp/apps/api
STAGING=/tmp/api_dist_new

if [ ! -d "$STAGING" ]; then
  echo "Staging dir $STAGING missing — re-run claudeuser tsc build first." >&2
  exit 1
fi

if [ "$(id -u)" -ne 0 ]; then
  echo "Run as root (sudo $0)." >&2
  exit 1
fi

echo "Backing up old dist..."
mv "$API_DIR/dist" "$API_DIR/dist.bak.$(date +%s)"

echo "Installing new dist..."
cp -r "$STAGING" "$API_DIR/dist"
chown -R root:root "$API_DIR/dist"

echo "Reloading PM2..."
pm2 reload ecosystem.config.cjs --update-env --cwd /var/apps/garage-erp

echo "Done. Verifying PDF routes mapped:"
sleep 2
grep -E "Mapped.*pdf" /var/log/garage-erp/api.out.log | tail -5

echo
echo "Redeploy complete."
