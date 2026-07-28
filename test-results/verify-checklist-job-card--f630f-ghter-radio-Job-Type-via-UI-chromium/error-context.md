# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: verify-checklist.spec.ts >> job card form persists checklist (lighter/radio) + Job Type via UI
- Location: tests/e2e/verify-checklist.spec.ts:17:5

# Error details

```
Error: Cig.Lighter → lighter:true

expect(received).toBe(expected) // Object.is equality

Expected: true
Received: undefined
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e2]:
    - banner [ref=e3]:
      - generic [ref=e4]:
        - button "Back" [ref=e5] [cursor=pointer]:
          - img [ref=e6]
        - generic [ref=e8]: KAS ERP
        - group "Language" [ref=e9]:
          - button "EN" [pressed] [ref=e10] [cursor=pointer]
          - button "ع" [ref=e11] [cursor=pointer]
        - generic [ref=e12]:
          - img [ref=e13]
          - generic [ref=e16]: admin@garage.local
          - generic [ref=e17]: ADMIN
        - button "Sign out" [ref=e18] [cursor=pointer]:
          - img [ref=e19]
    - main [ref=e22]:
      - generic [ref=e23]:
        - generic [ref=e24]:
          - generic [ref=e25]:
            - heading "JC-2026-0017" [level=1] [ref=e26]
            - paragraph [ref=e27]: UICHK-1 · Toyota Camry
          - generic [ref=e28]:
            - link "Edit" [ref=e29] [cursor=pointer]:
              - /url: /job-cards/cmpxsah29000jvgwrufzehm9j/edit
              - img [ref=e30]
              - text: Edit
            - button "Duplicate" [ref=e33] [cursor=pointer]:
              - img [ref=e34]
              - text: Duplicate
            - button "Delete" [ref=e37] [cursor=pointer]:
              - img [ref=e38]
              - text: Delete
            - button "Print" [ref=e42] [cursor=pointer]
            - button "PDF" [ref=e43] [cursor=pointer]
            - button "Print sticker" [ref=e44] [cursor=pointer]
            - button "Small label" [ref=e45] [cursor=pointer]
            - button "Create invoice" [ref=e46] [cursor=pointer]
        - generic [ref=e47]:
          - generic [ref=e48]:
            - heading "Customer / Vehicle" [level=2] [ref=e49]
            - generic [ref=e50]:
              - term [ref=e51]: Customer
              - definition [ref=e52]:
                - link "UI Checklist QA" [ref=e53] [cursor=pointer]:
                  - /url: /customers/cmpxsadhp000evgwrv0a07nw2
              - term [ref=e54]: Vehicle
              - definition [ref=e55]:
                - link "UICHK-1 · Toyota Camry" [ref=e56] [cursor=pointer]:
                  - /url: /vehicles/cmpxsadkz000gvgwrwgkfk8x9
              - term [ref=e57]: Received
              - definition [ref=e58]: 03 Jun 2026
              - term [ref=e59]: Expected
              - definition [ref=e60]: —
              - term [ref=e61]: Priority
              - definition [ref=e62]: —
          - generic [ref=e63]:
            - heading "Status" [level=2] [ref=e64]
            - paragraph [ref=e65]: Not set
            - generic [ref=e66]:
              - button "Vehicle received" [ref=e67] [cursor=pointer]
              - button "Inspection pending" [ref=e68] [cursor=pointer]
              - button "Quotation prepared" [ref=e69] [cursor=pointer]
              - button "Waiting for approval" [ref=e70] [cursor=pointer]
              - button "Approved" [ref=e71] [cursor=pointer]
              - button "Work in progress" [ref=e72] [cursor=pointer]
              - button "Parts pending" [ref=e73] [cursor=pointer]
              - button "Denting" [ref=e74] [cursor=pointer]
              - button "Painting" [ref=e75] [cursor=pointer]
              - button "Mechanical work" [ref=e76] [cursor=pointer]
              - button "Electrical work" [ref=e77] [cursor=pointer]
              - button "Quality check" [ref=e78] [cursor=pointer]
              - button "Ready for delivery" [ref=e79] [cursor=pointer]
              - button "Delivered" [ref=e80] [cursor=pointer]
              - button "Cancelled" [ref=e81] [cursor=pointer]
            - button "Close job" [ref=e82] [cursor=pointer]:
              - img [ref=e83]
              - text: Close job
        - generic [ref=e85]:
          - heading "Tasks" [level=2] [ref=e86]
          - paragraph [ref=e87]: No tasks
          - generic [ref=e88]:
            - textbox "Add task…" [ref=e89]
            - button [disabled] [ref=e90]:
              - img [ref=e91]
        - generic [ref=e93]:
          - heading "Items" [level=2] [ref=e94]
          - table [ref=e96]:
            - rowgroup [ref=e97]:
              - row "Type Name Qty Rate Amount" [ref=e98]:
                - columnheader "Type" [ref=e99]
                - columnheader "Name" [ref=e100]
                - columnheader "Qty" [ref=e101]
                - columnheader "Rate" [ref=e102]
                - columnheader "Amount" [ref=e103]
            - rowgroup
  - alert [ref=e104]
```

# Test source

```ts
  1  | import { test, expect, type Page } from '@playwright/test';
  2  | 
  3  | const WEB = process.env.QA_WEB ?? 'https://khathalsahala.duckdns.org';
  4  | const EMAIL = process.env.QA_EMAIL ?? 'admin@garage.local';
  5  | const PASSWORD = process.env.QA_PASSWORD ?? 'admin123';
  6  | 
  7  | async function login(page: Page) {
  8  |   await page.goto(WEB + '/login');
  9  |   await page.fill('#email', EMAIL);
  10 |   await page.fill('#password', PASSWORD);
  11 |   await Promise.all([
  12 |     page.waitForURL((u) => !u.toString().includes('/login'), { timeout: 20000 }),
  13 |     page.locator('form button').last().click(),
  14 |   ]);
  15 | }
  16 | 
  17 | test('job card form persists checklist (lighter/radio) + Job Type via UI', async ({ page, request }) => {
  18 |   test.setTimeout(120000);
  19 |   await login(page);
  20 |   const token = await page.evaluate(() => localStorage.getItem('garage_token'));
  21 |   const H = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
  22 | 
  23 |   const cust = await (await request.post(`${WEB}/api/customers`, { data: { name: 'UI Checklist QA', type: 'WALK_IN' }, headers: H })).json();
  24 |   const veh = await (await request.post(`${WEB}/api/vehicles`, { data: { customerId: cust.id, plateNumber: 'UICHK-1', make: 'Toyota', model: 'Camry' }, headers: H })).json();
  25 | 
  26 |   await page.goto(`${WEB}/job-cards/new?customerId=${cust.id}&vehicleId=${veh.id}`);
  27 |   await page.waitForTimeout(2500);
  28 | 
  29 |   // tick the two previously-broken items + a couple others, by their visible labels
  30 |   for (const label of ['Cig. Lighter', 'Radio/Cass', 'Jack']) {
  31 |     await page.locator('label', { hasText: new RegExp(`^${label.replace('.', '\\.')}$`) })
  32 |       .locator('input[type="checkbox"]').check();
  33 |   }
  34 |   await page.getByPlaceholder('WORKSHOP / DHOFAR INS').fill('UI TEST TYPE');
  35 | 
  36 |   await Promise.all([
  37 |     page.waitForURL(/\/job-cards\/[^/]+$/, { timeout: 20000 }),
  38 |     page.getByRole('button', { name: /save/i }).first().click(),
  39 |   ]);
  40 |   const id = page.url().split('/').pop();
  41 |   const jc = await (await request.get(`${WEB}/api/job-cards/${id}`, { headers: H })).json();
  42 |   console.log('PERSISTED_CHECKLIST:', JSON.stringify(jc.receptionChecklist));
  43 |   console.log('PERSISTED_JOBTYPE:', JSON.stringify(jc.jobType));
> 44 |   expect(jc.receptionChecklist?.lighter, 'Cig.Lighter → lighter:true').toBe(true);
     |                                                                        ^ Error: Cig.Lighter → lighter:true
  45 |   expect(jc.receptionChecklist?.radio, 'Radio/Cass → radio:true').toBe(true);
  46 |   expect(jc.receptionChecklist?.jack).toBe(true);
  47 |   expect(jc.jobType).toBe('UI TEST TYPE');
  48 | });
  49 | 
```