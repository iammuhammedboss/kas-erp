import { test } from '@playwright/test';

const WEB = process.env.QA_WEB ?? 'http://127.0.0.1:3001';

test('diagnose login network', async ({ page }) => {
  test.setTimeout(40000);
  const reqs: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/auth/login')) reqs.push(`REQ ${r.method()} ${r.url()}`); });
  page.on('response', async (r) => {
    if (r.url().includes('/auth/login')) {
      let body = '';
      try { body = (await r.text()).slice(0, 160); } catch {}
      console.log(`RESP ${r.status()} ${r.url()} :: ${body}`);
    }
  });
  page.on('requestfailed', (r) => { if (r.url().includes('/auth/login')) console.log(`REQFAILED ${r.url()} :: ${r.failure()?.errorText}`); });
  page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE_ERR:', m.text().slice(0, 160)); });

  await page.goto(WEB + '/login');
  await page.fill('#email', 'admin@garage.local');
  await page.fill('#password', 'admin123');
  await page.locator('form button').last().click();
  await page.waitForTimeout(5000);
  console.log('REQUESTS:', JSON.stringify(reqs));
  console.log('URL_AFTER:', page.url());
});
