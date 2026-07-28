#!/usr/bin/env bash
# In-place first-time bootstrap for an EXISTING droplet that already has
# Node, PM2, Nginx, Postgres, certbot installed and other apps running.
# This script ONLY:
#   - creates the `garage` Postgres role + `garage_erp` DB (if missing)
#   - creates /var/log/garage-erp
#   - prints next steps
# It does NOT touch other apps, Nginx sites, or PM2 processes.

set -euo pipefail

DB_PASSWORD="${DB_PASSWORD:-$(openssl rand -hex 16)}"

echo "▶ Creating Postgres role + database (idempotent)…"
sudo -u postgres psql -v ON_ERROR_STOP=1 <<SQL
DO \$\$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'garage') THEN
    CREATE ROLE garage WITH LOGIN PASSWORD '${DB_PASSWORD}';
  END IF;
END \$\$;
SQL
sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='garage_erp'" | grep -q 1 \
  || sudo -u postgres createdb -O garage garage_erp

echo "▶ Setting up log dir…"
mkdir -p /var/log/garage-erp /var/apps/garage-erp/uploads
chown -R root:root /var/log/garage-erp /var/apps/garage-erp/uploads

cat <<EOF

────────────────────────────────────────────────────────────
Postgres ready. Connection string:
  postgresql://garage:${DB_PASSWORD}@127.0.0.1:5432/garage_erp?schema=public

NEXT STEPS:

1. cp /var/apps/garage-erp/deploy/env.production.template /var/apps/garage-erp/.env
   nano /var/apps/garage-erp/.env
   - paste the password above into DATABASE_URL
   - generate JWT_SECRET:
       node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

2. Build, migrate, seed, boot (zero-touch on other apps):
       cd /var/apps/garage-erp
       SEED=1 bash deploy/deploy.sh

3. Add the Nginx site (does not touch your other sites):
       cp deploy/nginx.conf.example /etc/nginx/sites-available/garage-erp
       ln -sf /etc/nginx/sites-available/garage-erp /etc/nginx/sites-enabled/
       nginx -t && systemctl reload nginx

4. Get TLS:
       certbot --nginx -d khathalsahala.duckdns.org \\
         --email you@example.com --agree-tos --redirect -n
────────────────────────────────────────────────────────────
EOF
