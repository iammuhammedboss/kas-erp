import { test, expect, type Page } from '@playwright/test';

const WEB = process.env.QA_WEB ?? 'https://khathalsahala.duckdns.org';
const EMAIL = process.env.QA_EMAIL ?? 'admin@garage.local';
const PASSWORD = process.env.QA_PASSWORD ?? 'admin123';

async function login(page: Page) {
  await page.goto(WEB + '/login');
  await page.fill('#email', EMAIL);
  await page.fill('#password', PASSWORD);
  await Promise.all([
    page.waitForURL((u) => !u.toString().includes('/login'), { timeout: 20000 }),
    page.locator('form button').last().click(),
  ]);
}

test('job card form persists checklist (lighter/radio) + Job Type via UI', async ({ page, request }) => {
  test.setTimeout(120000);
  await login(page);
  const token = await page.evaluate(() => localStorage.getItem('garage_token'));
  const H = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const cust = await (await request.post(`${WEB}/api/customers`, { data: { name: 'UI Checklist QA', type: 'WALK_IN' }, headers: H })).json();
  const veh = await (await request.post(`${WEB}/api/vehicles`, { data: { customerId: cust.id, plateNumber: 'UICHK-1', make: 'Toyota', model: 'Camry' }, headers: H })).json();

  await page.goto(`${WEB}/job-cards/new?customerId=${cust.id}&vehicleId=${veh.id}`);
  await page.waitForTimeout(2500);

  // tick the two previously-broken items + a couple others, by their visible labels
  for (const label of ['Cig. Lighter', 'Radio/Cass', 'Jack']) {
    await page.locator('label', { hasText: new RegExp(`^${label.replace('.', '\\.')}$`) })
      .locator('input[type="checkbox"]').check();
  }
  await page.getByPlaceholder('WORKSHOP / DHOFAR INS').fill('UI TEST TYPE');

  await Promise.all([
    page.waitForURL(/\/job-cards\/[^/]+$/, { timeout: 20000 }),
    page.getByRole('button', { name: /save/i }).first().click(),
  ]);
  const id = page.url().split('/').pop();
  const jc = await (await request.get(`${WEB}/api/job-cards/${id}`, { headers: H })).json();
  console.log('PERSISTED_CHECKLIST:', JSON.stringify(jc.receptionChecklist));
  console.log('PERSISTED_JOBTYPE:', JSON.stringify(jc.jobType));
  expect(jc.receptionChecklist?.lighter, 'Cig.Lighter → lighter:true').toBe(true);
  expect(jc.receptionChecklist?.radio, 'Radio/Cass → radio:true').toBe(true);
  expect(jc.receptionChecklist?.jack).toBe(true);
  expect(jc.jobType).toBe('UI TEST TYPE');
});
