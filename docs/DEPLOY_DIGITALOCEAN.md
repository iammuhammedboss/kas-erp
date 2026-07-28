# Deploying Garage ERP on DigitalOcean with PM2

Single droplet, both apps managed by PM2, Nginx as reverse proxy, free TLS via Let's Encrypt.

## ⚡ This deployment

| Setting | Value |
|---|---|
| **Domain** | `khathalsahala.duckdns.org` |
| **Droplet IP** | `165.232.191.224` |
| **App dir** | `/var/apps/garage-erp` |
| **DB** | local Postgres on `127.0.0.1:5432`, db `garage_erp`, role `garage` |
| **API port** | `4000` (loopback only, behind Nginx) |
| **Web port** | `3000` (loopback only, behind Nginx) |
| **Public ports** | `80` and `443` via Nginx |

The Nginx config and env template are already pre-filled with this domain — no editing needed beyond the DB password and JWT secret.

### TL;DR (skip everything else if you already ran setup-droplet.sh)

```bash
ssh root@165.232.191.224
cd /var/apps/garage-erp
cp deploy/env.production.template .env && nano .env   # paste DB pwd + JWT secret
SEED=1 bash deploy/deploy.sh                          # first time only; later runs: bash deploy/deploy.sh
cp deploy/nginx.conf.example /etc/nginx/sites-available/garage-erp
ln -sf /etc/nginx/sites-available/garage-erp /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx
certbot --nginx -d khathalsahala.duckdns.org --email you@example.com --agree-tos --redirect -n
```

Open https://khathalsahala.duckdns.org/login → `admin@garage.local` / `admin123` → change password.

## 0. Sizing

The cheapest **$6/mo Basic Droplet (1 vCPU / 1 GB RAM)** is fine for ~5 concurrent users while you pilot. Upgrade to 2 GB before you onboard the full garage — Next.js + NestJS + Postgres on 1 GB will swap under load.

Pick **Ubuntu 24.04 LTS** when creating the droplet.

## 1. Free domain

There is no usable free TLD in 2026 (Freenom is dead). Two practical options:

| Option | Cost | What you get | Caveats |
|---|---|---|---|
| **DuckDNS** | Free forever | `yourname.duckdns.org` | Subdomain only, no email, no wildcard. Works with Let's Encrypt. |
| **Buy a real `.com`** | ~$10/yr at Porkbun/Namecheap | Anything you want | Cheapest first-year deals on `.xyz` / `.online` are ~$1. |

**Recommended**: start with DuckDNS for the pilot, switch to a real domain once the business commits. To set up DuckDNS:

1. Sign in at https://www.duckdns.org with GitHub/Google.
2. Pick a subdomain (e.g. `khathalsahala`).
3. Paste your droplet's **IPv4 address** into the "current ip" field, click "update ip".
4. The hostname `khathalsahala.duckdns.org` now resolves to your droplet.

To keep the IP fresh if your droplet's IP ever changes, install the DuckDNS cron from their setup page — but DigitalOcean droplets keep the same IP for the life of the droplet, so you usually won't need it.

## 2. Bootstrap the droplet

SSH in as `root`, then:

```bash
git clone https://github.com/<you>/garage-erp.git /var/apps/garage-erp
cd /var/apps/garage-erp
bash deploy/setup-droplet.sh khathalsahala.duckdns.org you@example.com
```

That installs Node 20, PM2, Nginx, Postgres, certbot, opens the firewall, and prints next-step commands. **Save the generated DB password** — you'll paste it into `.env`.

## 3. Configure the app

```bash
cp .env.production.example .env
nano .env       # paste DB password, set JWT_SECRET, set domain everywhere
```

Generate a strong JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Three values must use your real domain:
- `CORS_ORIGIN=https://khathalsahala.duckdns.org`
- `PUBLIC_TRACKING_URL=https://khathalsahala.duckdns.org/track`
- `NEXT_PUBLIC_API_URL=https://khathalsahala.duckdns.org`

`NEXT_PUBLIC_API_URL` is **baked into the web bundle at build time**, so always run `npm run build` after editing it.

## 4. Build, migrate, seed, boot

```bash
npm install
npm --workspace apps/api run prisma:generate
npm run db:deploy           # applies migrations idempotently — safe to re-run
npm run db:seed             # only on first boot; creates admin@garage.local / admin123
npm run build
mkdir -p /var/log/garage-erp
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup systemd -u root --hp /root      # run the command it prints, then `pm2 save` again
```

Confirm both services are up:

```bash
pm2 status
curl -s http://127.0.0.1:4000/api/auth/me     # 401 expected
curl -sI http://127.0.0.1:3000                 # 200 expected
```

## 5. Wire Nginx + TLS

```bash
cp deploy/nginx.conf.example /etc/nginx/sites-available/garage-erp
ln -sf /etc/nginx/sites-available/garage-erp /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

certbot --nginx -d khathalsahala.duckdns.org --email you@example.com --agree-tos --redirect -n
```

certbot updates the Nginx config in place and adds a cron job to auto-renew.

Visit `https://khathalsahala.duckdns.org/login` — log in as `admin@garage.local` / `admin123` and **change the password immediately** from the user menu.

## 6. Update flow

When you push new code:

```bash
cd /var/apps/garage-erp
git pull
npm install
npm --workspace apps/api run prisma:generate
npm run db:deploy
npm run build
pm2 reload ecosystem.config.cjs --update-env
```

`pm2 reload` does a zero-downtime swap. Logs live at `/var/log/garage-erp/{api,web}.{out,err}.log` and via `pm2 logs`.

## 7. Backups

Quick-and-dirty nightly DB dump to `/var/backups/garage-erp/`:

```bash
mkdir -p /var/backups/garage-erp
cat <<'CRON' >> /etc/crontab
15 2 * * * root pg_dump -U garage -h 127.0.0.1 garage_erp | gzip > /var/backups/garage-erp/garage_erp_$(date +\%Y\%m\%d).sql.gz
30 2 * * * root find /var/backups/garage-erp -name '*.sql.gz' -mtime +14 -delete
CRON
```

Add a Spaces (S3) sync if you want offsite backups; DigitalOcean Spaces is $5/mo for 250 GB.

For uploaded photos, mount a DigitalOcean Volume at `/var/apps/garage-erp/uploads` once you outgrow the droplet's disk.

## 8. Things to harden before real traffic

- Add `@nestjs/throttler` and rate-limit `/api/track` and `/api/auth/login`.
- Switch `STORAGE_DRIVER=s3` and point at DigitalOcean Spaces (cheap S3-compatible).
- Run `pm2 install pm2-logrotate` and configure log rotation.
- Add fail2ban for SSH.
- Disable root SSH login, use a sudo user with key-only auth.
- Set up uptime monitoring — UptimeRobot has a free tier.
