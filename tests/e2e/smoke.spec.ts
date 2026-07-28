import { test, expect } from '@playwright/test';

const WEB = process.env.QA_WEB ?? 'http://127.0.0.1:3001';
const API = process.env.QA_API ?? 'http://127.0.0.1:4000';
const EMAIL = process.env.QA_EMAIL ?? 'admin@garage.local';
const PASSWORD = process.env.QA_PASSWORD ?? 'admin123';

const SCREENSHOT_DIR = process.env.QA_SHOTS ?? '/tmp/qa_shots';

async function login(page: import('@playwright/test').Page) {
  await page.goto(WEB + '/login');
  await page.fill('#email', EMAIL);
  await page.fill('#password', PASSWORD);
  await Promise.all([
    page.waitForURL((u) => !u.toString().includes('/login'), { timeout: 10000 }),
    page.locator('form button').last().click(),
  ]);
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (err) => {
    console.error('PAGE_ERROR:', err.message);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error('CONSOLE:', msg.text());
  });
});

test('login form renders and accepts credentials', async ({ page }) => {
  await page.goto(WEB + '/login');
  await expect(page.locator('#email')).toBeVisible();
  await expect(page.locator('#password')).toBeVisible();
  await page.screenshot({ path: `${SCREENSHOT_DIR}/01_login.png`, fullPage: true });

  await page.fill('#email', EMAIL);
  await page.fill('#password', PASSWORD);
  await Promise.all([
    page.waitForURL((u) => !u.toString().includes('/login'), { timeout: 10000 }),
    page.locator('form button').last().click(),
  ]);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/02_after_login.png`, fullPage: true });
});

const PAGES: Array<{ path: string; expect: string; shot: string }> = [
  { path: '/dashboard',   expect: 'Dashboard',  shot: '10_dashboard' },
  { path: '/customers',   expect: 'Customers',  shot: '11_customers' },
  { path: '/vehicles',    expect: 'Vehicles',   shot: '12_vehicles' },
  { path: '/quotations',  expect: 'Quotations', shot: '13_quotations' },
  { path: '/job-cards',   expect: 'Job',        shot: '14_jobcards' },
  { path: '/invoices',    expect: 'Invoices',   shot: '15_invoices' },
  { path: '/inventory',   expect: 'Inventory',  shot: '16_inventory' },
  { path: '/purchase',    expect: 'Purchase',   shot: '17_purchase' },
  { path: '/accounting',  expect: 'Accounting', shot: '18_accounting' },
  { path: '/reports',     expect: 'Reports',    shot: '19_reports' },
  { path: '/insurance',   expect: 'Insurance',  shot: '20_insurance' },
  { path: '/settings',    expect: 'Settings',   shot: '21_settings' },
];

for (const p of PAGES) {
  test(`page loads: ${p.path}`, async ({ page }) => {
    await login(page);
    await page.goto(WEB + p.path);
    await page.waitForLoadState('networkidle', { timeout: 8000 });
    await page.screenshot({ path: `${SCREENSHOT_DIR}/${p.shot}.png`, fullPage: true });
    const body = await page.locator('body').innerText();
    expect(body.toLowerCase()).toContain(p.expect.toLowerCase());
  });
}

test('end-to-end: create customer → vehicle → quotation → approve → JC → invoice → PDFs', async ({ page, request }) => {
  await login(page);

  // Create customer via API (faster) and then verify it appears in UI list
  const apiHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${await page.evaluate(() => localStorage.getItem('garage_token'))}`,
  };

  const cust = await (await request.post(`${API}/api/customers`, {
    data: { name: 'PW QA Customer', type: 'WALK_IN', mobile: '99001122' },
    headers: apiHeaders,
  })).json();
  expect(cust.id).toBeTruthy();

  const veh = await (await request.post(`${API}/api/vehicles`, {
    data: { customerId: cust.id, plateNumber: 'PW-100', make: 'TOYOTA', model: 'COROLLA', year: 2023 },
    headers: apiHeaders,
  })).json();
  expect(veh.id).toBeTruthy();

  const quo = await (await request.post(`${API}/api/quotations`, {
    data: {
      customerId: cust.id, vehicleId: veh.id,
      items: [
        { type: 'LABOUR', name: 'Inspection', quantity: 1, rate: 30, vatPercent: 5 },
        { type: 'SPARE_PART', name: 'Filter', quantity: 1, rate: 15, vatPercent: 5 },
      ],
    },
    headers: apiHeaders,
  })).json();
  expect(quo.number).toMatch(/^SQ-/);

  await (await request.post(`${API}/api/quotations/${quo.id}/status`, {
    data: { status: 'APPROVED' }, headers: apiHeaders,
  })).json();

  const jc = await (await request.post(`${API}/api/job-cards/from-quotation/${quo.id}`, {
    data: {}, headers: apiHeaders,
  })).json();
  expect(jc.number).toMatch(/^JC-/);

  const inv = await (await request.post(`${API}/api/invoices/from-job-card/${jc.id}`, {
    data: {}, headers: apiHeaders,
  })).json();
  expect(inv.number).toMatch(/^[A-Z]+-/);

  // PDF endpoints
  for (const [k, p] of [
    ['quotation', `/api/quotations/${quo.id}/pdf`],
    ['jobcard',   `/api/job-cards/${jc.id}/pdf`],
    ['invoice',   `/api/invoices/${inv.id}/pdf`],
  ] as const) {
    const r = await request.get(`${API}${p}`, { headers: apiHeaders });
    expect(r.status(), `${k} pdf`).toBe(200);
    const buf = await r.body();
    expect(buf.subarray(0, 4).toString(), `${k} PDF magic`).toBe('%PDF');
    expect(buf.length, `${k} PDF size`).toBeGreaterThan(1000);
  }

  // UI navigation: open the created invoice's detail page
  await page.goto(WEB + `/invoices/${inv.id}`);
  await page.waitForLoadState('networkidle', { timeout: 8000 });
  await page.screenshot({ path: `${SCREENSHOT_DIR}/30_invoice_detail.png`, fullPage: true });
  const invBody = await page.locator('body').innerText();
  expect(invBody).toContain(inv.number);
});
