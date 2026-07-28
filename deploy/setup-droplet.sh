#!/usr/bin/env bash
# One-shot setup for a fresh DigitalOcean Ubuntu 22.04/24.04 droplet.
# Run as root: bash setup-droplet.sh

set -euo pipefail

DOMAIN="${1:-khathalsahala.duckdns.org}"
EMAIL="${2:-admin@khathalsahala.duckdns.org}"
APP_DIR="/var/apps/garage-erp"
DB_PASSWORD="${DB_PASSWORD:-$(openssl rand -hex 16)}"

echo "▶ Updating system…"
apt-get update -y && apt-get upgrade -y

echo "▶ Installing Node 20, build tools, Nginx, Postgres, certbot…"
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs build-essential git nginx postgresql postgresql-contrib certbot python3-certbot-nginx ufw

echo "▶ Installing PM2 globally…"
npm install -g pm2

echo "▶ Configuring firewall…"
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

echo "▶ Creating Postgres user + database…"
sudo -u postgres psql <<SQL
DO \$\$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'garage') THEN
    CREATE ROLE garage WITH LOGIN PASSWORD '${DB_PASSWORD}';
  END IF;
END \$\$;
SELECT 'CREATE DATABASE garage_erp OWNER garage' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'garage_erp')\gexec
SQL

echo "▶ Setting up log directory…"
mkdir -p /var/log/garage-erp /var/www/letsencrypt

echo "▶ Cloning / preparing app directory at ${APP_DIR}…"
mkdir -p "${APP_DIR}"

cat <<EOF

────────────────────────────────────────────────────────────
NEXT STEPS (do these manually, the script doesn't deploy code):

1. Push your repo to the droplet (git clone or rsync) into:
     ${APP_DIR}

2. Create ${APP_DIR}/.env from the pre-filled template:
     cp ${APP_DIR}/deploy/env.production.template ${APP_DIR}/.env
     nano ${APP_DIR}/.env
   Paste this Postgres password into DATABASE_URL:

     ${DB_PASSWORD}

   Generate a JWT_SECRET with:
     node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

3. Build & boot:
     cd ${APP_DIR}
     bash deploy/deploy.sh        # runs install, migrate, seed (first time), build, pm2 start

4. Wire Nginx + TLS:
     cp ${APP_DIR}/deploy/nginx.conf.example /etc/nginx/sites-available/garage-erp
     ln -sf /etc/nginx/sites-available/garage-erp /etc/nginx/sites-enabled/
     rm -f /etc/nginx/sites-enabled/default
     nginx -t && systemctl reload nginx
     certbot --nginx -d ${DOMAIN} --email ${EMAIL} --agree-tos --redirect -n
────────────────────────────────────────────────────────────
EOF
