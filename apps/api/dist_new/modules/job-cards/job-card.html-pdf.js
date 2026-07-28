"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildJobCardHtml = buildJobCardHtml;
exports.renderJobCardPdfHtml = renderJobCardPdfHtml;
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const doc_layout_1 = require("../../common/pdf/doc-layout");
const FONT_DIR = path_1.default.join(__dirname, '..', '..', 'assets', 'fonts');
const KAS_NAME_AR = 'خط السهالة ش.م.م';
const KAS_SUBTITLE_AR = 'إصلاح وسمكرة ودهان المركبات';
const KAS_SUBTITLE_EN = 'Repair, Polishing & Painting of Motor Vehicles';
function arDigits(input) {
    if (input == null)
        return '';
    return String(input).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
}
function esc(v) {
    if (v == null)
        return '';
    return String(v)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
function fontDataUri(file) {
    try {
        const buf = fs_1.default.readFileSync(path_1.default.join(FONT_DIR, file));
        return `data:font/truetype;charset=utf-8;base64,${buf.toString('base64')}`;
    }
    catch {
        return '';
    }
}
function groupItems(items) {
    const GROUPS = [
        { key: 'labour', label: 'LABOUR CHARGES', types: ['LABOUR'] },
        { key: 'parts', label: 'SPARE PARTS', types: ['SPARE_PART'] },
        { key: 'paint', label: 'PAINT MATERIALS', types: ['PAINT_MATERIAL'] },
        { key: 'cons', label: 'CONSUMABLES', types: ['CONSUMABLE'] },
        { key: 'service', label: 'SERVICES', types: ['SERVICE'] },
    ];
    const buckets = new Map();
    for (const g of GROUPS)
        buckets.set(g.key, { label: g.label, qty: 0, amount: 0, details: [] });
    for (const it of items) {
        const group = GROUPS.find((g) => g.types.includes(it.type));
        const bucket = group ? buckets.get(group.key) : (() => {
            const k = `other-${it.id ?? it.name}`;
            if (!buckets.has(k))
                buckets.set(k, { label: it.name || 'OTHER', qty: 0, amount: 0, details: [] });
            return buckets.get(k);
        })();
        bucket.qty += Number(it.quantity ?? 0);
        bucket.amount += Number(it.amount ?? 0);
        if (group && it.name)
            bucket.details.push(String(it.name));
    }
    return [...buckets.values()].filter((b) => b.qty > 0 || b.amount > 0 || b.details.length > 0);
}
function yn(present) {
    return present ? 'Y' : 'N';
}
function buildJobCardHtml(jc, company) {
    const cairoReg = fontDataUri('Cairo-Regular.ttf');
    const cairoBold = fontDataUri('Cairo-Bold.ttf');
    const claim = jc.insuranceClaim ?? null;
    const customer = jc.customer ?? {};
    const v = jc.vehicle ?? {};
    const persisted = (jc.receptionChecklist ?? {});
    const ownerName = claim?.vehicleOwnerName ?? v.ownerName ?? '';
    const customerLabel = `${customer.name ?? ''}${customer.mobile ? ' / ' + customer.mobile : ''}`;
    const customerAddr = (customer.address ?? '').replace(/\s*\n\s*/g, ', ').trim();
    const jobTypeText = jc.jobType
        ?? jc.insuranceClaim?.insuranceCompany?.alias
        ?? (jc.insuranceClaim ? 'INSURANCE' : 'WORKSHOP');
    const crNumber = company.crNumber ?? '1745930';
    const postalCode = company.postalCode ?? '121';
    const country = company.country ?? 'SULTANATE OF OMAN';
    const gsm = company.gsm1 ?? company.phone ?? '97761666';
    const poBox = company.poBox ?? '6';
    const phone = company.phone ?? company.gsm1 ?? '97761666';
    const companyNameEn = company.name ?? 'KHATH ALSAHALA LLC';
    const footerAddrEn = (company.address ?? 'SOUTH MABELA, MUSCAT - SULTANATE OF OMAN')
        .replace(/\s*\n\s*/g, ', ').trim();
    const footerAddrAr = (company.addressArabic ?? 'المعبيلة الجنوبية - مسقط - سلطنة عمان').trim();
    const groups = groupItems(jc.items ?? []);
    const totalQty = groups.reduce((acc, g) => acc + g.qty, 0);
    const grand = Number(jc.grandTotal ?? groups.reduce((acc, g) => acc + g.amount, 0));
    const serviceRows = groups.map((g, i) => {
        const details = g.details.length
            ? `<div class="grp-detail">${g.details.map(esc).join('<br>')}</div>`
            : '';
        return `
      <tr>
        <td class="c-sn">${i + 1}.</td>
        <td class="c-desc">
          <div class="grp-title">${esc(g.label)}</div>
          ${details}
        </td>
        <td class="num">${(0, doc_layout_1.fmt3)(g.qty)}</td>
        <td class="num">---</td>
        <td class="num">${(0, doc_layout_1.fmt3)(g.amount)}</td>
      </tr>`;
    }).join('');
    const recdDate = (0, doc_layout_1.formatDateSlash)(jc.date ?? jc.createdAt);
    const delDate = (0, doc_layout_1.formatDateSlash)(jc.expectedDelivery ?? jc.closedAt);
    const authorisation = 'I hereby authorise the above repair work to be done with necessary materials and grant your ' +
        'employees permission to drive the above vehicle on the roads, and accept your terms and ' +
        'conditions for any work carried out in your workshop, details for which are provided on the ' +
        'invoice for this work, a copy of which is available on request. I also confirm that I have ' +
        `removed all items of value from the above vehicle and accept that ${esc(companyNameEn)} will not ` +
        'be held responsible for any subsequent loss.';
    const arabicTerms = 'أقرّ بالموافقة على إجراء أعمال الإصلاح المذكورة أعلاه باستخدام المواد اللازمة، وأمنح موظفيكم ' +
        'الإذن بقيادة المركبة على الطرق، وأقبل الشروط والأحكام الخاصة بأي عمل يُنفَّذ في الورشة والمبيّنة ' +
        'في الفاتورة وتتوفّر نسخة منها عند الطلب. كما أؤكّد أنني أزلت جميع الأشياء الثمينة من المركبة، ' +
        'وأن خط السهالة ش.م.م غير مسؤولة عن أي فقدان لاحق.';
    return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8" />
<title>Job Card — ${esc(jc.number ?? '')}</title>
<style>
  ${cairoReg ? `@font-face { font-family: "Cairo"; font-weight: 400; src: url("${cairoReg}") format("truetype"); }` : ''}
  ${cairoBold ? `@font-face { font-family: "Cairo"; font-weight: 700; src: url("${cairoBold}") format("truetype"); }` : ''}

  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: Arial, "Helvetica Neue", Helvetica, sans-serif;
    color: #000; font-size: 9px; line-height: 1.3;
    -webkit-print-color-adjust: exact; print-color-adjust: exact;
  }
  /* Uppercase Latin text to match the printed reference (Arabic unaffected). */
  .page { text-transform: uppercase; }
  .ar, [lang="ar"] {
    font-family: "Cairo", "Noto Naskh Arabic", "Tajawal", "Segoe UI", sans-serif;
    direction: rtl; unicode-bidi: isolate; text-transform: none;
  }

  .page {
    width: 210mm; min-height: 297mm; padding: 7mm; background: #fff;
  }

  table { border-collapse: collapse; width: 100%; table-layout: fixed; }
  td, th { border: 1px solid #000; padding: 2px 4px; vertical-align: middle; }
  .noborder, .noborder td, .noborder th { border: 0; }
  .label { font-weight: 700; white-space: nowrap; }
  .b { font-weight: 700; }
  .center { text-align: center; }
  .right  { text-align: right; }
  .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .upper { text-transform: uppercase; }

  /* Header */
  .header { border: 0; margin-bottom: 4px; }
  .header td { border: 0; vertical-align: top; padding: 0; }
  .hdr-left  { width: 29%; text-align: left;  line-height: 1; }
  .hdr-mid   { width: 42%; text-align: center; white-space: nowrap; }
  .hdr-right { width: 29%; line-height: 1; }
  .hdr-mid .en-name { font-size: 20px; font-weight: 700; letter-spacing: .5px; white-space: nowrap; }
  .hdr-mid .ar-name { font-size: 19px; font-weight: 700; margin-top: 2px; }
  .hdr-mid .en-sub  { font-size: 8.5px; letter-spacing: .3px; margin-top: 3px; }
  .hdr-mid .ar-sub  { font-size: 11px; margin-top: 1px; }
  .hdr-line, .hdr-row { height: 15px; display: flex; align-items: center; }
  .hdr-left .hdr-line { justify-content: flex-start; }
  .hdr-row { gap: 4px; justify-content: flex-start; }
  .hdr-right .hdr-row { direction: rtl; }

  .title-bar { border: 1px solid #000; border-bottom: 0; display: flex; align-items: stretch; }
  .title-bar > div { padding: 3px 6px; display: flex; align-items: center; }
  .title-bar .tb-left  { width: 32%; font-weight: 700; }
  .title-bar .tb-mid   { flex: 1; justify-content: center; font-size: 15px; font-weight: 700; letter-spacing: 2px; border-left: 1px solid #000; border-right: 1px solid #000; }
  .title-bar .tb-right { width: 32%; font-weight: 700; }

  .meta td { height: 16px; }
  .meta .label { background: #fff; width: 14%; }
  .meta .val { width: 36%; }

  .checklist td { text-align: center; }
  .checklist .clabel { font-weight: 700; text-align: left; background:#fff; }

  .service th { background: #fff; font-weight: 700; text-align: center; }
  .service .c-sn   { width: 6%;  text-align: center; }
  .service .c-desc { width: 58%; text-align: left; }
  .service .c-qty  { width: 10%; }
  .service .c-unit { width: 10%; }
  .service .c-est  { width: 16%; }
  .service td.num  { vertical-align: middle; }
  .service .grp-title { font-weight: 700; }
  .service .grp-detail { font-size: 8px; line-height: 1.35; padding-left: 10px; }
  .service .total-row td { font-weight: 700; }

  .bd-head { display:flex; }
  .bd-head > div { border:1px solid #000; border-top:0; padding:3px 6px; font-weight:700; }
  .bd-head .bd-left { width: 50%; border-right:0; }
  .bd-head .bd-right { width: 50%; }
  .bd-body { display:flex; border:1px solid #000; border-top:0; }
  .bd-diagram { width: 50%; border-right:1px solid #000; padding:6px; display:flex; align-items:center; justify-content:center; }
  .bd-terms { width: 50%; padding:6px 8px; }
  .bd-terms .en-terms { font-size: 7.5px; line-height: 1.45; text-align: justify; }
  .bd-terms .ar-heading { font-weight:700; font-size: 11px; margin: 6px 0 2px; text-align: right; }
  .bd-terms .ar-terms { font-size: 9px; line-height: 1.7; text-align: justify; }
  .sign-line { margin-top: 10px; border-top: 1px solid #000; padding-top: 2px; font-size: 8px; }

  .footer { margin-top: 6px; }
  .footer td { border: 1px solid #000; padding: 3px 6px; width: 50%; vertical-align: top; line-height: 1.6; }
  .footer .f-ar { text-align: right; }

  @page { size: A4; margin: 0; }
</style>
</head>
<body>
<div class="page">

  <!-- HEADER -->
  <table class="header">
    <tr>
      <td class="hdr-left">
        <div class="hdr-line">C.R. NO. : ${esc(crNumber)}</div>
        <div class="hdr-line">POSTAL CODE : ${esc(postalCode)}</div>
        <div class="hdr-line">${esc(country)}</div>
        <div class="hdr-line">GSM : ${esc(gsm)}</div>
      </td>
      <td class="hdr-mid">
        <div class="en-name">${esc(companyNameEn)}</div>
        <div class="ar-name ar" lang="ar" dir="rtl">${esc(KAS_NAME_AR)}</div>
        <div class="en-sub upper">${esc(KAS_SUBTITLE_EN)}</div>
        <div class="ar-sub ar" lang="ar" dir="rtl">${esc(KAS_SUBTITLE_AR)}</div>
      </td>
      <td class="hdr-right ar" lang="ar" dir="rtl">
        <div class="hdr-row"><span class="label">س.ت :</span><span>${esc(arDigits(crNumber))}</span></div>
        <div class="hdr-row"><span class="label">الرمز البريدي :</span><span>${esc(arDigits(postalCode))}</span></div>
        <div class="hdr-row"><span>سلطنة عمان</span></div>
        <div class="hdr-row"><span class="label">نقال :</span><span>${esc(arDigits(gsm))}</span></div>
      </td>
    </tr>
  </table>

  <!-- TITLE BAR -->
  <div class="title-bar">
    <div class="tb-left">JOB CARD NO. :&nbsp; ${esc(jc.number ?? '')}</div>
    <div class="tb-mid">JOB CARD</div>
    <div class="tb-right">
      <table class="noborder" style="font-size:9px">
        <tr><td class="label" style="width:50%">RECD. DATE :</td><td>${esc(recdDate)}</td></tr>
        <tr><td class="label">DEL. DATE :</td><td>${esc(delDate)}</td></tr>
      </table>
    </div>
  </div>

  <!-- CUSTOMER / VEHICLE METADATA -->
  <table class="meta">
    <tr>
      <td class="label">CUSTOMER NAME /MOB.</td>
      <td class="val" colspan="3">${esc(customerLabel)}</td>
    </tr>
    <tr>
      <td class="label">ADDRESS</td>
      <td class="val" colspan="3">${esc(customerAddr)}</td>
    </tr>
    <tr>
      <td class="label">USER</td>
      <td class="val" colspan="3">${esc(ownerName)}</td>
    </tr>
    <tr>
      <td class="label">MAKE</td><td class="val">${esc(v.make ?? '')}</td>
      <td class="label">REG. NO.</td><td class="val">${esc(v.plateNumber ?? '')}</td>
    </tr>
    <tr>
      <td class="label">MODEL</td><td class="val">${esc(v.model ?? '')}</td>
      <td class="label">YEAR</td><td class="val">${esc(v.year != null ? v.year : '')}</td>
    </tr>
    <tr>
      <td class="label">CHASSIS NO.</td><td class="val">${esc(v.chassisNumber ?? '')}</td>
      <td class="label">K.M.</td><td class="val">${esc(v.odometer != null ? v.odometer : '')}</td>
    </tr>
    <tr>
      <td class="label">ENGINE NO.</td><td class="val">${esc(v.engineNumber ?? '')}</td>
      <td class="label">CIG. LIGHTER</td><td class="val">${yn(!!persisted.lighter)}</td>
    </tr>
    <tr>
      <td class="label">CLAIM NO.</td><td class="val">${esc(claim?.claimNumber ?? '')}</td>
      <td class="label">JOB TYPE</td><td class="val">${esc(jobTypeText)}</td>
    </tr>
  </table>

  <!-- RECEPTION CHECKLIST -->
  <table class="checklist">
    <tr>
      <td class="clabel" rowspan="2" style="width:14%;vertical-align:middle">RECEPTION<br>CHECKLIST</td>
      <td class="clabel" style="width:9%">JACK</td><td style="width:5%">${yn(!!persisted.jack)}</td>
      <td class="clabel" style="width:9%">TOOL BOX</td><td style="width:5%">${yn(!!persisted.toolBox)}</td>
      <td class="clabel" style="width:10%">SP. WHEEL</td><td style="width:5%">${yn(!!persisted.spareWheel)}</td>
      <td class="clabel" style="width:10%">WIPERS</td><td style="width:5%">${yn(!!persisted.wipers)}</td>
      <td class="clabel" style="width:11%">CIG. LIGHTER</td><td style="width:5%">${yn(!!persisted.lighter)}</td>
    </tr>
    <tr>
      <td class="clabel">RADIO / CASS.</td><td>${yn(!!persisted.radio)}</td>
      <td class="clabel">WHEEL CAPS</td><td>${yn(!!persisted.wheelCaps)}</td>
      <td class="clabel">MATTING</td><td>${yn(!!persisted.matting)}</td>
      <td class="clabel">ANTENNA</td><td>${yn(!!persisted.antenna)}</td>
      <td class="clabel">JOB TYPE</td><td>${esc(jobTypeText)}</td>
    </tr>
  </table>

  <!-- SERVICE REQUESTED -->
  <table class="service">
    <thead>
      <tr>
        <th class="c-sn">S.N.</th>
        <th class="c-desc">SERVICE REQUESTED</th>
        <th class="c-qty">QTY.</th>
        <th class="c-unit">UNIT</th>
        <th class="c-est">ESTIMATE R.O.</th>
      </tr>
    </thead>
    <tbody>
      ${serviceRows || '<tr><td class="c-sn"></td><td class="c-desc"></td><td class="num"></td><td class="num"></td><td class="num"></td></tr>'}
      <tr class="total-row">
        <td class="c-sn"></td>
        <td class="right b">GRAND TOTAL</td>
        <td class="num">${(0, doc_layout_1.fmt3)(totalQty)}</td>
        <td class="num">N.A.</td>
        <td class="num">${(0, doc_layout_1.fmt3)(grand)}</td>
      </tr>
    </tbody>
  </table>

  <!-- BODY DAMAGE REPORT -->
  <div class="bd-head">
    <div class="bd-left">BODY DAMAGE REPORT</div>
    <div class="bd-right">SERVICE ADVISOR'S NAME</div>
  </div>
  <div class="bd-body">
    <div class="bd-diagram">
      <svg viewBox="0 0 300 150" width="100%" height="150" preserveAspectRatio="xMidYMid meet"
           fill="none" stroke="#000" stroke-width="1.2">
        <rect x="55" y="30" width="190" height="90" rx="26" ry="26"/>
        <path d="M95 40 L120 62 L120 88 L95 110"/>
        <path d="M205 40 L180 62 L180 88 L205 110"/>
        <line x1="120" y1="62" x2="180" y2="62"/>
        <line x1="120" y1="88" x2="180" y2="88"/>
        <rect x="78" y="20" width="34" height="12" rx="3"/>
        <rect x="78" y="118" width="34" height="12" rx="3"/>
        <rect x="190" y="20" width="34" height="12" rx="3"/>
        <rect x="190" y="118" width="34" height="12" rx="3"/>
        <line x1="125" y1="30" x2="125" y2="22"/>
        <line x1="125" y1="120" x2="125" y2="128"/>
        <text x="30" y="78" font-size="9" stroke="none" fill="#000" text-anchor="middle" transform="rotate(-90 30 78)">REAR BUMPER</text>
        <text x="270" y="78" font-size="9" stroke="none" fill="#000" text-anchor="middle" transform="rotate(90 270 78)">FRONT BUMPER</text>
        <text x="92" y="78" font-size="8" stroke="none" fill="#000" text-anchor="middle">BOOT</text>
        <text x="150" y="78" font-size="8" stroke="none" fill="#000" text-anchor="middle">BONNET</text>
      </svg>
    </div>
    <div class="bd-terms">
      <div class="en-terms upper">${esc(authorisation)}</div>
      <div class="ar-heading ar" lang="ar" dir="rtl">الشروط والأحكام</div>
      <div class="ar-terms ar" lang="ar" dir="rtl">${esc(arabicTerms)}</div>
      <div class="sign-line">Customer Sign. : ${jc.customerSignedAt ? esc((0, doc_layout_1.formatDateSlash)(jc.customerSignedAt)) : '____________________'}</div>
    </div>
  </div>

  <!-- FOOTER -->
  <table class="footer">
    <tr>
      <td class="f-en">
        <div>C.R. NO : ${esc(crNumber)} &nbsp;-&nbsp; P.O. BOX : ${esc(poBox)} &nbsp;-&nbsp; TEL : ${esc(phone)}</div>
        <div>ADDRESS : ${esc(footerAddrEn)}</div>
      </td>
      <td class="f-ar ar" lang="ar" dir="rtl">
        <div>س.ت : ${esc(arDigits(crNumber))} &nbsp;-&nbsp; ص.ب : ${esc(arDigits(poBox))} &nbsp;-&nbsp; ت : ${esc(arDigits(phone))}</div>
        <div>العنوان: ${esc(footerAddrAr)}</div>
      </td>
    </tr>
  </table>

</div>
</body>
</html>`;
}
let browserPromise = null;
async function getBrowser() {
    if (!browserPromise) {
        const { chromium } = require('playwright');
        browserPromise = chromium.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
        browserPromise.catch(() => { browserPromise = null; });
    }
    return browserPromise;
}
async function renderJobCardPdfHtml(jc, company) {
    const html = buildJobCardHtml(jc, company);
    const browser = await getBrowser();
    const page = await browser.newPage();
    try {
        await page.setContent(html, { waitUntil: 'networkidle' });
        const pdf = await page.pdf({
            format: 'A4',
            printBackground: true,
            preferCSSPageSize: true,
            margin: { top: '0', bottom: '0', left: '0', right: '0' },
        });
        return pdf;
    }
    finally {
        await page.close();
    }
}
//# sourceMappingURL=job-card.html-pdf.js.map