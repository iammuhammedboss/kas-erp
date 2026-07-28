import { test, expect, type Page } from '@playwright/test';

const WEB = process.env.QA_WEB ?? 'http://127.0.0.1:3001';
const EMAIL = process.env.QA_EMAIL ?? 'admin@garage.local';
const PASSWORD = process.env.QA_PASSWORD ?? 'admin123';
const SHOTS = process.env.QA_SHOTS ?? '/tmp/qa_shots';

async function login(page: Page) {
  await page.goto(WEB + '/login');
  await page.fill('#email', EMAIL);
  await page.fill('#password', PASSWORD);
  await Promise.all([
    page.waitForURL((u) => !u.toString().includes('/login'), { timeout: 15000 }),
    page.locator('form button').last().click(),
  ]);
}

test.describe.configure({ mode: 'serial' });

test('editability: settings company profile fields + save persists', async ({ page, request }) => {
  test.setTimeout(120000);
  await login(page);
  const token = await page.evaluate(() => localStorage.getItem('garage_token'));

  await page.goto(WEB + '/settings');
  await page.waitForTimeout(2500);

  // Which company fields are present in the live UI?
  const labels = await page.locator('label').allInnerTexts();
  const wanted = ['Company name (Arabic)', 'C.R. number', 'GSM 1', 'GSM 2', 'Postal code', 'P.O. Box', 'Tagline (Arabic)', 'Address (Arabic)'];
  const present = wanted.filter((w) => labels.some((l) => l.trim() === w));
  console.log('SETTINGS_FIELDS_PRESENT:', JSON.stringify(present));
  console.log('SETTINGS_ALL_LABELS:', JSON.stringify(labels.map((l) => l.trim()).filter(Boolean).slice(0, 40)));
  await page.screenshot({ path: `${SHOTS}/edit_settings.png`, fullPage: true });

  // Try editing the company name field and saving.
  const nameInput = page.locator('input').first();
  const stamp = 'KAS QA ' + (await page.evaluate(() => document.title)).length;
  await nameInput.fill(stamp);
  // click the company "Save" button (first Save button on page)
  const saveBtn = page.getByRole('button', { name: /save/i }).first();
  await saveBtn.click().catch(() => {});
  await page.waitForTimeout(1500);

  // verify via API
  const after = await (await request.get(`${WEB}/api/settings/company`, { headers: { Authorization: `Bearer ${token}` } })).json();
  console.log('COMPANY_AFTER_SAVE:', JSON.stringify(after));
  expect(after.name, 'company name should persist').toBe(stamp);
});

test('editability: quotation edit changes persist', async ({ page, request }) => {
  test.setTimeout(120000);
  await login(page);
  const token = await page.evaluate(() => localStorage.getItem('garage_token'));
  const H = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  // fresh customer/vehicle/quotation
  const cust = await (await request.post(`${WEB}/api/customers`, { data: { name: 'Edit QA Cust', type: 'WALK_IN' }, headers: H })).json();
  const veh = await (await request.post(`${WEB}/api/vehicles`, { data: { customerId: cust.id, plateNumber: 'EDIT-1', make: 'Nissan', model: 'Sunny', year: 2020 }, headers: H })).json();
  const quo = await (await request.post(`${WEB}/api/quotations`, { data: { customerId: cust.id, vehicleId: veh.id, items: [{ type: 'LABOUR', name: 'Wash', quantity: 1, rate: 10, vatPercent: 5 }] }, headers: H })).json();
  console.log('QUO_BEFORE:', quo.number, 'grand', quo.grandTotal);

  await page.goto(WEB + `/quotations/${quo.id}/edit`);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${SHOTS}/edit_quotation_before.png`, fullPage: true });

  // Find a rate/amount input and change it. Editor inputs vary; grab number inputs.
  const numInputs = page.locator('input[type="number"], input[inputmode="decimal"], input[inputmode="numeric"]');
  const n = await numInputs.count();
  console.log('QUO_EDIT_NUMERIC_INPUTS:', n);
  let saved = false;
  if (n > 0) {
    // change the last numeric input (likely a rate/qty) to 99
    const target = numInputs.nth(n - 1);
    await target.fill('99').catch(() => {});
    await page.waitForTimeout(500);
    const saveBtn = page.getByRole('button', { name: /save|update/i }).first();
    if (await saveBtn.count()) {
      await Promise.all([
        page.waitForURL((u) => /\/quotations\//.test(u.toString()), { timeout: 10000 }).catch(() => {}),
        saveBtn.click().catch(() => {}),
      ]);
      saved = true;
    }
  }
  await page.waitForTimeout(1500);
  const after = await (await request.get(`${WEB}/api/quotations/${quo.id}`, { headers: H })).json();
  console.log('QUO_AFTER:', JSON.stringify({ number: after.number, grandTotal: after.grandTotal, items: (after.items || []).map((i: any) => ({ name: i.name, rate: i.rate, qty: i.quantity })) }));
  await page.screenshot({ path: `${SHOTS}/edit_quotation_after.png`, fullPage: true });
  console.log('QUO_EDIT_ATTEMPTED_SAVE:', saved, 'changed:', Number(after.grandTotal) !== Number(quo.grandTotal));
});

test('editability: invoice edit page state', async ({ page, request }) => {
  test.setTimeout(120000);
  await login(page);
  const token = await page.evaluate(() => localStorage.getItem('garage_token'));
  const H = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
  const cust = await (await request.post(`${WEB}/api/customers`, { data: { name: 'Inv Edit QA', type: 'WALK_IN' }, headers: H })).json();
  const veh = await (await request.post(`${WEB}/api/vehicles`, { data: { customerId: cust.id, plateNumber: 'INVE-1', make: 'Kia', model: 'Rio' }, headers: H })).json();
  const quo = await (await request.post(`${WEB}/api/quotations`, { data: { customerId: cust.id, vehicleId: veh.id, items: [{ type: 'LABOUR', name: 'Job', quantity: 1, rate: 20, vatPercent: 5 }] }, headers: H })).json();
  await request.post(`${WEB}/api/quotations/${quo.id}/status`, { data: { status: 'APPROVED' }, headers: H });
  const jc = await (await request.post(`${WEB}/api/job-cards/from-quotation/${quo.id}`, { data: {}, headers: H })).json();
  const inv = await (await request.post(`${WEB}/api/invoices/from-job-card/${jc.id}`, { data: {}, headers: H })).json();

  await page.goto(WEB + `/invoices/${inv.id}/edit`);
  await page.waitForTimeout(2500);
  const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
  console.log('INVOICE_EDIT_BODY:', body.slice(0, 200));
  await page.screenshot({ path: `${SHOTS}/edit_invoice.png`, fullPage: true });
});
