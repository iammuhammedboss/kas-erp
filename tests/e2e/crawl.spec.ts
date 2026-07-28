import { test, expect, type Page } from '@playwright/test';
import * as fs from 'fs';

const WEB = process.env.QA_WEB ?? 'http://127.0.0.1:3001';
const EMAIL = process.env.QA_EMAIL ?? 'admin@garage.local';
const PASSWORD = process.env.QA_PASSWORD ?? 'admin123';
const SHOTS = process.env.QA_SHOTS ?? '/tmp/qa_shots';
const REPORT = process.env.QA_REPORT ?? '/tmp/qa_report.json';

fs.mkdirSync(SHOTS, { recursive: true });

type RouteResult = {
  name: string;
  path: string;
  httpStatus: number | null;
  pageErrors: string[];
  consoleErrors: string[];
  failedRequests: { method: string; url: string; status: number }[];
  overlay: string | null;
  bodyLen: number;
  bodySnippet: string;
  emptyish: boolean;
};

const report: { seeds: Record<string, any>; routes: RouteResult[]; seedErrors: any[] } = {
  seeds: {},
  routes: [],
  seedErrors: [],
};

test.describe.configure({ mode: 'serial' });

let token = '';

async function login(page: Page) {
  await page.goto(WEB + '/login');
  await page.fill('#email', EMAIL);
  await page.fill('#password', PASSWORD);
  await Promise.all([
    page.waitForURL((u) => !u.toString().includes('/login'), { timeout: 15000 }),
    page.locator('form button[disabled], form button').last().click(),
  ]);
  token = (await page.evaluate(() => localStorage.getItem('garage_token'))) ?? '';
}

test('full UI crawl', async ({ page, request }) => {
  test.setTimeout(300_000);
  await login(page);
  expect(token, 'login should yield a token').toBeTruthy();

  const H = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
  const api = async (method: 'post' | 'put', path: string, data: any) => {
    let r = await request[method](`${WEB}/api${path}`, { data, headers: H });
    if (r.status() >= 500) { // retry once on transient server error
      r = await request[method](`${WEB}/api${path}`, { data, headers: H });
    }
    const txt = await r.text();
    let body: any = null;
    try { body = txt ? JSON.parse(txt) : null; } catch { body = txt; }
    if (!r.ok()) report.seedErrors.push({ path, status: r.status(), body });
    return { ok: r.ok(), status: r.status(), body };
  };

  // ---- Seed data so detail/edit pages have real IDs ----
  const seeds: Record<string, any> = {};
  const cust = await api('post', '/customers', { name: 'QA Crawl Customer', type: 'WALK_IN', mobile: '99887766' });
  seeds.customerId = cust.body?.id;

  const veh = await api('post', '/vehicles', { customerId: seeds.customerId, plateNumber: 'QA-777', make: 'Toyota', model: 'Corolla', year: 2022 });
  seeds.vehicleId = veh.body?.id;

  const quo = await api('post', '/quotations', {
    customerId: seeds.customerId, vehicleId: seeds.vehicleId,
    items: [
      { type: 'LABOUR', name: 'Diagnostics', quantity: 1, rate: 25, vatPercent: 5 },
      { type: 'SPARE_PART', name: 'Oil Filter', quantity: 2, rate: 8, vatPercent: 5 },
    ],
  });
  seeds.quotationId = quo.body?.id;

  if (seeds.quotationId) {
    await api('post', `/quotations/${seeds.quotationId}/status`, { status: 'APPROVED' });
    const jc = await api('post', `/job-cards/from-quotation/${seeds.quotationId}`, {});
    seeds.jobCardId = jc.body?.id;
    if (seeds.jobCardId) {
      const inv = await api('post', `/invoices/from-job-card/${seeds.jobCardId}`, {});
      seeds.invoiceId = inv.body?.id;
    }
  }

  const ins = await api('post', '/insurance/companies', { name: 'QA Insurance Co', alias: 'QAI', prefix: 'QAI' });
  seeds.insuranceId = ins.body?.id;

  const item = await api('post', '/inventory/items', { name: 'QA Brake Pad', barcode: 'QABP0001', unit: 'pcs', purchaseRate: 3, sellingRate: 6, openingStock: 50, minStock: 5 });
  seeds.itemId = item.body?.id;

  report.seeds = seeds;
  console.log('SEEDS:', JSON.stringify(seeds));
  console.log('SEED ERRORS:', JSON.stringify(report.seedErrors, null, 2));

  // ---- Route inventory ----
  const routes: { name: string; path: string }[] = [
    { name: 'login', path: '/login' },
    { name: 'dashboard', path: '/dashboard' },
    { name: 'customers-list', path: '/customers' },
    { name: 'customers-new', path: '/customers/new' },
    { name: 'customers-detail', path: `/customers/${seeds.customerId}` },
    { name: 'customers-statement', path: `/customers/${seeds.customerId}/statement` },
    { name: 'customers-payments', path: `/customers/${seeds.customerId}/payments` },
    { name: 'customers-payments-new', path: `/customers/${seeds.customerId}/payments/new` },
    { name: 'vehicles-list', path: '/vehicles' },
    { name: 'vehicles-new', path: '/vehicles/new' },
    { name: 'vehicles-detail', path: `/vehicles/${seeds.vehicleId}` },
    { name: 'quotations-list', path: '/quotations' },
    { name: 'quotations-new', path: '/quotations/new' },
    { name: 'quotations-detail', path: `/quotations/${seeds.quotationId}` },
    { name: 'quotations-edit', path: `/quotations/${seeds.quotationId}/edit` },
    { name: 'jobcards-list', path: '/job-cards' },
    { name: 'jobcards-new', path: '/job-cards/new' },
    { name: 'jobcards-detail', path: `/job-cards/${seeds.jobCardId}` },
    { name: 'jobcards-edit', path: `/job-cards/${seeds.jobCardId}/edit` },
    { name: 'invoices-list', path: '/invoices' },
    { name: 'invoices-new', path: '/invoices/new' },
    { name: 'invoices-detail', path: `/invoices/${seeds.invoiceId}` },
    { name: 'invoices-edit', path: `/invoices/${seeds.invoiceId}/edit` },
    { name: 'inventory-list', path: '/inventory' },
    { name: 'purchase-list', path: '/purchase' },
    { name: 'purchase-new', path: '/purchase/new' },
    { name: 'accounting', path: '/accounting' },
    { name: 'reports', path: '/reports' },
    { name: 'insurance', path: '/insurance' },
    { name: 'insurance-companies', path: '/insurance/companies' },
    { name: 'insurance-companies-new', path: '/insurance/companies/new' },
    { name: 'insurance-companies-detail', path: `/insurance/companies/${seeds.insuranceId}` },
    { name: 'settings', path: '/settings' },
    { name: 'track', path: '/track' },
  ];

  for (const r of routes) {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    const failedRequests: { method: string; url: string; status: number }[] = [];

    const onPageError = (e: Error) => pageErrors.push(e.message);
    const onConsole = (m: any) => { if (m.type() === 'error') consoleErrors.push(m.text()); };
    const onResponse = (resp: any) => {
      const s = resp.status();
      if (s >= 400) {
        const u = resp.url();
        // ignore favicon / static noise
        if (!/favicon|\.map$/.test(u)) failedRequests.push({ method: resp.request().method(), url: u.replace(WEB, ''), status: s });
      }
    };
    page.on('pageerror', onPageError);
    page.on('console', onConsole);
    page.on('response', onResponse);

    let httpStatus: number | null = null;
    try {
      const resp = await page.goto(WEB + r.path, { waitUntil: 'domcontentloaded', timeout: 20000 });
      httpStatus = resp ? resp.status() : null;
    } catch (e: any) {
      pageErrors.push('NAV_FAILED: ' + e.message);
    }
    // let client-side data/render settle
    await page.waitForTimeout(2500);

    const overlay = await page.evaluate(() => {
      const sel = document.querySelector('nextjs-portal') ||
        document.querySelector('[data-nextjs-dialog]') ||
        document.querySelector('#nextjs__container_errors_desc');
      if (sel) return (sel.textContent || '').slice(0, 300);
      const bodyTxt = document.body?.innerText || '';
      if (/Application error: a client-side exception|This page could not be found|Internal Server Error|something went wrong/i.test(bodyTxt)) {
        return bodyTxt.slice(0, 300);
      }
      return null;
    });

    const bodyText = await page.locator('body').innerText().catch(() => '');
    const bodySnippet = bodyText.replace(/\s+/g, ' ').trim().slice(0, 200);
    const emptyish = bodyText.replace(/\s+/g, '').length < 40;

    await page.screenshot({ path: `${SHOTS}/${r.name}.png`, fullPage: true }).catch(() => {});

    page.off('pageerror', onPageError);
    page.off('console', onConsole);
    page.off('response', onResponse);

    report.routes.push({
      name: r.name, path: r.path, httpStatus,
      pageErrors, consoleErrors, failedRequests,
      overlay, bodyLen: bodyText.length, bodySnippet, emptyish,
    });

    const flag = pageErrors.length || overlay || failedRequests.length || emptyish ? '⚠️' : '✓';
    console.log(`${flag} ${r.name} (${r.path}) http=${httpStatus} err=${pageErrors.length} con=${consoleErrors.length} 4xx=${failedRequests.length} empty=${emptyish}`);
  }

  fs.writeFileSync(REPORT, JSON.stringify(report, null, 2));
  console.log('REPORT WRITTEN:', REPORT);
});
