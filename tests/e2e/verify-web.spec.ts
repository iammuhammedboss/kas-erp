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

test('settings page shows new company fields + logo control (read-only)', async ({ page }) => {
  test.setTimeout(60000);
  await login(page);
  await page.goto(WEB + '/settings');
  await page.waitForTimeout(2500);

  const labels = (await page.locator('label').allInnerTexts()).map((l) => l.trim());
  const wanted = ['Company name (Arabic)', 'Tagline (Arabic)', 'P.O. Box', 'Address (Arabic)', 'Company logo (Job Card header)'];
  const present = wanted.filter((w) => labels.some((l) => l === w));
  console.log('NEW_FIELDS_PRESENT:', JSON.stringify(present));
  const fileInputs = await page.locator('input[type="file"]').count();
  console.log('FILE_INPUTS:', fileInputs);
  await page.screenshot({ path: `${SHOTS}/verify_settings.png`, fullPage: true });
  expect(present.length, 'all new company fields + logo label should render').toBe(wanted.length);
  expect(fileInputs, 'logo file input should exist').toBeGreaterThan(0);
});
