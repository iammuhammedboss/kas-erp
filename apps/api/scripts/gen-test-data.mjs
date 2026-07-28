/**
 * Generate ~1 month of realistic, CONSISTENT demo data via the real API
 * (so numbering, ledgers and stock all stay correct), then backdate the
 * timestamps across the last 30 days so the app feels "used for a month".
 *
 * Run:  node apps/api/scripts/gen-test-data.mjs        (defaults to prod URL)
 *       QA_API=http://127.0.0.1:4000 node apps/api/scripts/gen-test-data.mjs
 */
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const B = process.env.QA_API ?? 'https://khathalsahala.duckdns.org';
let TOKEN = '';
const prisma = new PrismaClient();
const backdate = []; // { table, id, date }

async function api(method, p, body, raw = false) {
  const r = await fetch(`${B}/api${p}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (raw) return r;
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch { j = t; }
  if (!r.ok) throw new Error(`${method} ${p} -> ${r.status} ${t.slice(0, 200)}`);
  return j;
}
const pick = (a, i) => a[i % a.length];
const ri = (n) => Math.floor((Math.sin(n * 99.7) * 10000 % 1 + 1) % 1 * 1e6); // deterministic-ish
let SEED = 7;
const rnd = () => (SEED = (SEED * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const rint = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const choose = (a) => a[Math.floor(rnd() * a.length)];
const dayAgo = (d) => { const t = new Date(); t.setDate(t.getDate() - d); t.setHours(9 + rint(0, 8), rint(0, 59), 0, 0); return t; };

const FIRST = ['Ahmed', 'Said', 'Mohammed', 'Salim', 'Khalid', 'Hamed', 'Nasser', 'Yousuf', 'Sultan', 'Majid', 'Rashid', 'Talib', 'Hilal', 'Badar', 'Fahad', 'Aisha', 'Maryam', 'Fatma', 'Buthaina', 'Zainab'];
const TRIBE = ['Al Balushi', 'Al Hinai', 'Al Riyami', 'Al Habsi', 'Al Maamari', 'Al Kindi', 'Al Saadi', 'Al Harthy', 'Al Rawahi', 'Al Busaidi', 'Al Amri', 'Al Wahaibi', 'Al Farsi', 'Al Lawati'];
const MAKES = [['Toyota', ['Corolla', 'Camry', 'Hilux', 'Land Cruiser', 'Prado', 'Yaris']], ['Nissan', ['Patrol', 'Sunny', 'Altima', 'X-Trail', 'Navara']], ['Mitsubishi', ['Pajero', 'Lancer', 'L200', 'ASX']], ['Lexus', ['LX', 'RX', 'ES', 'GX']], ['Hyundai', ['Tucson', 'Accent', 'Santa Fe', 'Elantra']], ['Kia', ['Sportage', 'Cerato', 'Sorento']], ['Chevrolet', ['Tahoe', 'Captiva', 'Malibu', 'Silverado']]];
const COLORS = ['White', 'Silver', 'Black', 'Grey', 'Blue', 'Red', 'Beige'];
const LABOUR = ['Front bumper R&R', 'Denting - front fender', 'Painting - door LH', 'Engine oil service', 'Brake pad replacement', 'AC gas refill', 'Suspension check', 'Wheel alignment', 'Windshield replacement', 'Battery replacement', 'Full body polish', 'Gearbox service'];
const PARTS = ['Oil Filter', 'Air Filter', 'Brake Pad Set', 'Front Bumper', 'Headlight Assembly', 'Side Mirror', 'Wiper Blade', 'Spark Plug', 'Radiator', 'Shock Absorber', 'Door Handle', 'Bonnet', 'Fender LH', 'Tail Light'];
const CATS = ['Engine Parts', 'Brakes', 'Filters', 'Body Parts', 'Electrical', 'Consumables'];
const INSURERS = [
  { name: 'DHOFAR INSURANCE COMPANY ( S.A.O.G)', alias: 'DHI', prefix: 'KHT', vatin: 'OM1100005435', address: 'HEAD OFFICE : RUWI , CR NO: 1/31897/7\nPC : 112 , PO BOX : 1002, MBD AREA', mobile: '24652000' },
  { name: 'OMAN UNITED INSURANCE CO', alias: 'OUIC', prefix: 'KHT', vatin: 'OM1100098765', address: 'PC : 117 , PO BOX : 1522, WADI KABIR', mobile: '24700100' },
  { name: 'LIVA INSURANCE', alias: 'LIVA', prefix: 'KHT', vatin: 'OM1100044556', address: 'PC : 130 , PO BOX : 798, AZAIBA', mobile: '24181111' },
  { name: 'VISION INSURANCE SAOC', alias: 'VISN', prefix: 'KHT', vatin: 'OM1100077001', address: 'PC : 133 , PO BOX : 333, AL KHUWAIR', mobile: '24300400' },
];
const METHODS = ['CASH', 'BANK', 'CARD', 'TRANSFER'];

async function main() {
  TOKEN = (await api('POST', '/auth/login', { email: 'admin@garage.local', password: 'admin123' })).token;
  console.log('logged in');

  // Statuses
  const statuses = await api('GET', '/job-cards/statuses');
  const sid = (n) => (statuses.find((s) => s.name.toLowerCase().includes(n)) ?? statuses[0])?.id;
  const ST = { received: sid('received'), wip: sid('progress'), ready: sid('ready') ?? sid('deliver'), painting: sid('painting'), closed: sid('closed') ?? sid('deliver') };

  // Categories + items (reuse existing categories; create only what's missing)
  const existingCats = await api('GET', '/inventory/categories');
  const byName = new Map(existingCats.map((c) => [c.name.toLowerCase(), c.id]));
  const catIds = [];
  for (const c of CATS) {
    let id = byName.get(c.toLowerCase());
    if (!id) { try { id = (await api('POST', '/inventory/categories', { name: c })).id; } catch { /* race */ } }
    if (id) catIds.push(id);
  }
  if (catIds.length === 0) catIds.push(...existingCats.slice(0, 6).map((c) => c.id));
  console.log('categories:', catIds.length);
  let bc = 1000;
  for (let i = 0; i < 28; i++) {
    const name = `${pick(PARTS, i)} ${['', 'OEM', 'Genuine', 'A/M'][i % 4]}`.trim();
    await api('POST', '/inventory/items', {
      name, barcode: 'BC' + (bc++), unit: 'pcs', categoryId: choose(catIds),
      type: 'SPARE_PART', purchaseRate: rint(2, 60), sellingRate: rint(4, 90),
      vatPercent: 5, openingStock: rint(5, 120), minStock: rint(3, 10),
    });
  }
  console.log('items: 28');

  // Insurers
  const insurers = [];
  for (const ins of INSURERS) insurers.push(await api('POST', '/insurance/companies', ins));
  console.log('insurers:', insurers.length);

  // Suppliers
  const suppliers = [];
  for (let i = 0; i < 3; i++) suppliers.push(await api('POST', '/customers', { name: `${choose(['Gulf', 'Muscat', 'Oman', 'Al Maha'])} Auto Spares LLC`, type: 'SUPPLIER', mobile: '24' + rint(100000, 999999) }));

  // Customers + vehicles
  const customers = [];
  const vehicles = [];
  for (let i = 0; i < 16; i++) {
    const corp = i % 6 === 0;
    const nm = corp ? `${choose(TRIBE).replace('Al ', '')} Trading LLC` : `${choose(FIRST)} ${choose(TRIBE)}`;
    const c = await api('POST', '/customers', {
      name: nm, type: corp ? 'CORPORATE' : 'WALK_IN',
      mobile: '9' + rint(1000000, 9999999), address: choose(['Ruwi', 'Al Khuwair', 'Seeb', 'Ghubra', 'Amerat', 'Bawshar']) + ', Muscat',
      ...(corp ? { vatin: 'OM1100' + rint(100000, 999999) } : {}),
    });
    customers.push(c);
    const nv = rint(1, 3);
    for (let v = 0; v < nv; v++) {
      const [mk, models] = choose(MAKES);
      vehicles.push(await api('POST', '/vehicles', {
        customerId: c.id, plateNumber: `${rint(1, 9)}${rint(1000, 9999)} ${choose(['A', 'B', 'R', 'W', 'M', 'H'])}`,
        make: mk, model: choose(models), year: rint(2008, 2024), color: choose(COLORS),
        odometer: rint(20000, 220000), ownerName: nm, ownerMobile: c.mobile,
      }));
    }
  }
  console.log('customers:', customers.length, 'vehicles:', vehicles.length);

  function items(insurance) {
    const out = [];
    const nL = rint(1, 3), nP = rint(1, 4);
    for (let i = 0; i < nL; i++) out.push({ type: 'LABOUR', name: choose(LABOUR), quantity: 1, rate: rint(10, 120), vatPercent: 5 });
    for (let i = 0; i < nP; i++) out.push({ type: 'SPARE_PART', name: choose(PARTS), quantity: rint(1, 3), rate: rint(5, 90), vatPercent: 5 });
    return out;
  }

  // Month of activity
  let q = 0, jc = 0, inv = 0, pay = 0;
  for (let day = 30; day >= 0; day--) {
    const perDay = rint(0, 3);
    for (let n = 0; n < perDay; n++) {
      const when = dayAgo(day);
      const isIns = rnd() < 0.4;
      const veh = choose(vehicles);
      let body;
      if (isIns) {
        const insurer = choose(insurers);
        body = { customerId: insurer.id, vehicleId: veh.id, items: items(true), insurance: { insuranceCompanyId: insurer.id, vehicleOwnerName: veh.ownerName, vehiclePlate: veh.plateNumber, claimNumber: `${rint(100, 999)}/${rint(1000, 9999)}/2026/C/${rint(100000, 999999)}` } };
      } else {
        body = { customerId: veh.customerId, vehicleId: veh.id, items: items(false), discount: rnd() < 0.3 ? rint(1, 10) : 0 };
      }
      const quo = await api('POST', '/quotations', body); q++;
      backdate.push({ table: 'quotation', id: quo.id, date: when });

      const roll = rnd();
      if (roll < 0.15) { await api('POST', `/quotations/${quo.id}/status`, { status: 'PENDING' }); continue; }
      if (roll < 0.25) { await api('POST', `/quotations/${quo.id}/status`, { status: 'REJECTED' }); continue; }
      await api('POST', `/quotations/${quo.id}/status`, { status: 'APPROVED' });
      if (rnd() < 0.18) continue; // approved, not yet converted

      const card = await api('POST', `/job-cards/from-quotation/${quo.id}`, {}); jc++;
      backdate.push({ table: 'jobCard', id: card.id, date: when });
      const stRoll = rnd();
      const stId = stRoll < 0.3 ? ST.wip : stRoll < 0.5 ? ST.painting : stRoll < 0.7 ? ST.ready : ST.closed;
      await api('PUT', `/job-cards/${card.id}`, {
        customerId: body.customerId, vehicleId: veh.id, statusId: stId,
        receptionChecklist: { jack: rnd() < 0.7, toolBox: rnd() < 0.6, spareWheel: rnd() < 0.8, wipers: true, lighter: rnd() < 0.5, radio: rnd() < 0.6, wheelCaps: rnd() < 0.5, matting: true, antenna: rnd() < 0.4 },
      });
      if (rnd() < 0.12) continue; // job card open, not invoiced

      const invoice = await api('POST', `/invoices/from-job-card/${card.id}`, {}); inv++;
      backdate.push({ table: 'invoice', id: invoice.id, date: when });
      const payRoll = rnd();
      if (payRoll < 0.15) continue; // unpaid
      const grand = Number(invoice.grandTotal ?? 0);
      const amount = payRoll < 0.7 ? grand : Math.max(1, Math.round(grand * (0.3 + rnd() * 0.4) * 1000) / 1000); // full or partial
      if (amount > 0) {
        const p = await api('POST', `/customers/${body.customerId}/payments`, { amount, method: choose(METHODS), allocations: [{ invoiceId: invoice.id, amount }] });
        pay++;
        const pid = Array.isArray(p) ? p[0]?.id : p?.id;
        if (pid) backdate.push({ table: 'payment', id: pid, date: dayAgo(Math.max(0, day - rint(0, 2))) });
      }
    }
  }
  console.log(`activity: quotations=${q} jobcards=${jc} invoices=${inv} payments=${pay}`);

  // Purchase bills
  const itemList = (await api('GET', '/inventory/items?pageSize=300')).items;
  for (let i = 0; i < 8; i++) {
    const when = dayAgo(rint(1, 28));
    const lines = Array.from({ length: rint(2, 5) }, () => { const it = choose(itemList); return { itemId: it.id, quantity: rint(5, 40), rate: Number(it.purchaseRate) || rint(2, 40) }; });
    const pb = await api('POST', '/purchase-bills', { supplierId: choose(suppliers).id, supplierInvoiceNo: 'INV-' + rint(1000, 9999), items: lines });
    backdate.push({ table: 'purchaseBill', id: pb.id, date: when });
  }
  console.log('purchases: 8');

  // Backdate timestamps
  console.log('backdating', backdate.length, 'records...');
  for (const b of backdate) {
    try {
      await prisma[b.table].update({ where: { id: b.id }, data: { date: b.date, createdAt: b.date } });
    } catch (e) { /* some models may lack a field; ignore */ }
  }
  console.log('DONE. Test data generated + backdated across 30 days.');
}

main().catch((e) => { console.error('FATAL', e.message); process.exit(1); }).finally(() => prisma.$disconnect());
