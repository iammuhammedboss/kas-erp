# Implementation Notes — module-by-module status

This document maps the PRD sections to what is **implemented**, **scaffolded**, or **deferred**, so the team knows exactly where to pick up.

## Legend

- ✅ Implemented end-to-end (API + UI)
- 🟨 Scaffolded — schema/API exists, UI is partial or stubbed
- 🟧 Schema only — API not exposed yet
- 🟥 Deferred — phase 2

---

## Auth & RBAC (PRD §8)
- ✅ JWT login, password hashing (bcrypt)
- ✅ 7 roles enforced via `RolesGuard`
- ✅ Per-endpoint `@Roles(...)` decorators
- 🟨 User CRUD UI (only admin-create endpoint, no UI list yet)
- 🟥 Forgot-password flow, activity log UI

## Customers (PRD §9)
- ✅ CRUD, search, types, alias, VATIN, opening balance
- ✅ Detail page with vehicles + outstanding
- ✅ Duplicate detection by mobile / VATIN / name
- 🟨 Customer document uploads (schema ready, no UI)

## Vehicles (PRD §10)
- ✅ CRUD + search by plate / chassis / VIN
- ✅ Detail page with photos, history (job cards + invoices)
- ✅ Photo upload with category (mobile camera supported via `capture="environment"`)

## Insurance (PRD §11)
- ✅ Insurance companies (customers with type=INSURANCE)
- ✅ Claim entity with claim/policy/surveyor/LPO/approval fields
- ✅ Quotation/job-card/invoice can be linked to a claim
- ✅ Alias-based invoice numbering (e.g. `KHT-DHI-10001`)
- 🟨 Insurance UI list (API ready)

## Document numbering (PRD §12)
- ✅ `DocumentNumberSeries` — per docType, customer alias, financial year, branch
- ✅ Atomic allocation in serializable transaction
- ✅ Auto-bootstrap default series if none exists
- ✅ Admin endpoints CRUD on series

## Quotations (PRD §13)
- ✅ Create/update/duplicate, line items with 5 types
- ✅ Statuses: DRAFT / PENDING / APPROVED / REJECTED / REVISED
- ✅ Convert approved quotation → job card
- 🟨 PDF print (invoice PDF pattern works; same for quotation)
- 🟥 Email/WhatsApp delivery

## Job cards (PRD §14)
- ✅ Create, line items, tasks, mechanic assignment, status, priority
- ✅ Convert quotation → job card carries items + claim
- ✅ Convert job card → invoice
- ✅ QR payload signed with HMAC, stored on job card
- ✅ Worker can toggle task done from job-card detail page (mobile-friendly)

## Vehicle photos (PRD §15)
- ✅ Upload (multipart), categories from `PHOTO_CATEGORIES`
- ✅ Server-side preview generation via sharp
- ✅ Mandatory-photo rules stored in `Setting.mandatoryPhotos`
- 🟨 Enforcement of mandatory photos at save time (rules stored, but blocking validation not wired)

## Damage (PRD §16)
- ✅ Schema for reports + marks (point/rect/circle/freehand)
- ✅ Manual marking endpoint, AI marks supported with `aiConfidence` + `acceptedByStaff`
- 🟨 UI canvas for damage marking (deferred — easiest to build with Konva later)
- 🟥 AI model integration (interface in place — call from outside service then POST marks)

## Sticker printing (PRD §17)
- ✅ Server-side sticker PDF (80×50 and 50×30 mm)
- ✅ Per-job QR payload + Code-128 barcode
- ✅ Marks `stickerPrintedAt`
- 🟨 Bluetooth thermal printer SDK (waiting for hardware decision)

## Customer tracking portal (PRD §18)
- ✅ Public `/track` page, no auth, no OTP
- ✅ Lookup by Vehicle code, Job Card #, or QR payload
- ✅ Privacy settings honoured (`Setting.customerPrivacy`)
- ✅ Internal remarks NEVER exposed

## Invoices (PRD §19)
- ✅ Tax / Proforma / Sales / Insurance / Walk-in / Salvage types
- ✅ VAT default from settings, editable per line
- ✅ Auto stock consumption for items with `itemId`
- ✅ Server-side PDF with QR + line items
- ✅ Insurance numbering uses alias series

## Accounting (PRD §20)
- ✅ Chart of accounts (seeded)
- ✅ Voucher + LedgerEntry models
- ✅ Auto-posting on sales invoice (Dr A/R, Cr Sales, Cr VAT Output)
- ✅ Auto-posting on receipt voucher
- ✅ VAT report endpoint
- 🟨 Manual journal voucher endpoint (`POST /accounting/vouchers`)
- 🟥 P&L, Balance Sheet, Trial Balance — straightforward to add via grouped LedgerEntry queries

## Inventory (PRD §21)
- ✅ Items, categories, current stock vs min stock, low-stock filter
- ✅ Stock movement history per item
- ✅ Barcode lookup endpoint
- 🟨 Item ledger UI

## Purchase (PRD §22)
- ✅ Purchase bill creates stock movements + increments inventory
- 🟨 Auto-post to A/P ledger (model exists, posting wired only for sales)

## Reports & Dashboard (PRD §23)
- ✅ Dashboard cards (today vehicles, open jobs, pending quotes, ready for delivery, low stock, today/month sales, outstanding A/R, pending insurance)
- ✅ Mechanic workload report
- 🟧 Sales / vehicle history / job-card / inventory / outstanding receivable / outstanding payable / insurance claim reports — endpoints to be added per template

## PDF & Print (PRD §25)
- ✅ Invoice PDF (English layout) with logo + VATIN + QR
- ✅ Sticker PDF (small + default sizes)
- 🟨 Quotation / Job card / Damage report / Vouchers PDFs — same renderer pattern, easy to add
- 🟧 Arabic RTL PDF — pdfkit works with embedded TTF; ship a Noto Arabic font file later

## Admin settings (PRD §26)
- ✅ Settings keyed JSON store: company, vatPercent, currency, mandatoryPhotos, customerPrivacy, etc.
- ✅ UI page for company + VAT
- 🟨 UI for departments / job statuses / damage categories / sticker template (CRUD via API, UI pending)

## i18n & RTL (PRD §6)
- ✅ next-intl with EN + AR message catalogs
- ✅ Cookie-based locale switch with full reload
- ✅ `dir="rtl"` on `<html>` for Arabic; Tailwind logical properties used (`me-`, `ms-`, `text-start`/`text-end`)
- 🟨 More translations needed as new pages land — pattern is clear

## PWA / Android (PRD §5)
- ✅ Web manifest + service worker (cache-first for assets, network-first for HTML)
- ✅ Apple PWA meta + theme color
- ✅ Mobile-friendly layouts
- 🟨 Offline quotation/job draft queue
- 🟥 Native Android app

## Data migration (PRD §27)
- 🟥 CSV importer (later) — schema can ingest opening balances directly via Prisma seed

## Performance / security (PRD §28)
- ✅ Pagination on all list endpoints
- ✅ Class-validator validation pipe with whitelist
- ✅ JWT secret via env, password hashed with bcrypt
- ✅ Photo file-size limit (15 MB)
- 🟨 Rate limiting (add `@nestjs/throttler` if exposed publicly)
- 🟨 Audit log writer middleware (model exists)

---

## Known TODOs to harden before production

1. Wire mandatory-photo validation into vehicle save / job-card close.
2. Add P&L / Balance Sheet / Trial Balance reports.
3. Embed Arabic font in PDFs and add RTL invoice layout.
4. Implement `audit_log` write middleware.
5. Add a status-management UI (currently editable via settings, not a dedicated screen).
6. Replace the simple HMAC QR payload with a JWT-style signed token if you need expiry.
7. Move uploads to S3/MinIO in prod (`STORAGE_DRIVER=s3` already wired into env; storage adapter is local-only today).
