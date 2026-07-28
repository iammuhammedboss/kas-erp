# Garage ERP

Modern Garage ERP for Oman: customers, vehicles, insurance jobs, quotations, job cards, tax invoices, inventory, accounting foundation, QR/barcode tracking, and a customer tracking portal. Web + PWA, English + Arabic (RTL).

## Stack

- **Backend**: NestJS 10, Prisma, PostgreSQL, JWT auth, RBAC
- **Frontend**: Next.js 14 (App Router), Tailwind CSS, next-intl (EN/AR + RTL), PWA
- **Storage**: Local FS in dev, S3-compatible in prod (MinIO bundled)
- **PDF**: Server-side via pdfkit
- **QR/Barcode**: `qrcode` + `bwip-js`

## Repo layout

```
garage-erp/
  apps/
    api/        NestJS REST API + Prisma schema
    web/        Next.js 14 (App Router) + PWA
  packages/
    shared/     Shared TypeScript types/enums
  docker-compose.yml   Postgres + MinIO
```

## First-time setup

```bash
cp .env.example .env
docker compose up -d           # postgres + minio
npm install
npm run db:migrate             # creates schema
npm run db:seed                # admin user + defaults
npm run dev                    # api on :4000, web on :3000
```

Default admin: `admin@garage.local` / `admin123` — change immediately.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Run API and Web together |
| `npm run build` | Build both apps |
| `npm run db:migrate` | Apply Prisma migrations |
| `npm run db:seed` | Seed roles, statuses, departments, admin user |
| `npm run db:reset` | Drop & recreate (dev only) |

## What's implemented (MVP foundation)

- Multi-tenant-ready monorepo, env templates, Docker Postgres + MinIO
- Prisma schema covering 30+ entities from PRD section 30
- Auth: register-disabled, JWT login, password hashing
- RBAC with 7 roles (Admin, Manager, Accountant, Service Advisor, Mechanic, Storekeeper, Customer)
- REST APIs: customers, vehicles, insurance, quotations, job cards, invoices, photos, inventory, purchase bills, settings, document numbering
- Quotation → Job card → Invoice conversion endpoints
- Vehicle photos upload with category tags
- Manual damage marker storage (AI hook left pluggable)
- QR/barcode + sticker PDF generation
- Customer tracking portal (no OTP, by Vehicle ID / Job Card ID)
- Settings module (VAT %, prefixes, mandatory photos, statuses, departments, damage categories — all configurable)
- Document numbering with insurance alias series
- Web: login, dashboard, customers, vehicles, quotations, job cards, invoices, settings, public tracking page
- i18n EN/AR with RTL layout switch
- PWA manifest + service worker

## What's stubbed / phase 2

- Full double-entry accounting posting (entities + voucher endpoints exist; auto-posting rules wired only for sales invoice)
- Profit & loss / balance sheet / trial balance reports
- AI damage detection (interface defined, no model integrated)
- WhatsApp / SMS notifications
- CSV import for Busy migration
- Native Android app (PWA covers Android use today)
- Bluetooth thermal printer (browser print works; SDK chosen after hardware purchase)

See `docs/IMPLEMENTATION_NOTES.md` for module-by-module status.

## License

Proprietary — internal use.
