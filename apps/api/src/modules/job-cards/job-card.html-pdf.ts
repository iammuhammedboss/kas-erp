/**
 * Job Card PDF — HTML/CSS renderer via headless Chromium (Playwright).
 *
 * Arabic text is written in logical (natural) order and wrapped in dir="rtl"
 * lang="ar". The browser bidi engine positions it correctly — no manual
 * word-reversal needed.
 *
 * Cairo Arabic fonts are inlined as base64 @font-face so rendering never
 * depends on a network round-trip (server may be offline).
 */
import path from 'path';
import fs from 'fs';
import { Company, fmt3, formatDateSlash, groupLineItemsByCategory, GroupedLineItems } from '../../common/pdf/doc-layout';

const FONT_DIR = path.join(__dirname, '..', '..', 'assets', 'fonts');

const KAS_NAME_AR = 'خط السهالة ش.م.م';
const KAS_SUBTITLE_AR = 'إصلاح وسمكرة ودهان المركبات';
const KAS_SUBTITLE_EN = 'Repair, Polishing & Painting of Motor Vehicles';

type GroupedItem = GroupedLineItems;

function arDigits(input: string | number | null | undefined): string {
  if (input == null) return '';
  return String(input).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
}

function esc(v: unknown): string {
  if (v == null) return '';
  return String(v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fontDataUri(file: string): string {
  try {
    const buf = fs.readFileSync(path.join(FONT_DIR, file));
    return `data:font/truetype;charset=utf-8;base64,${buf.toString('base64')}`;
  } catch {
    return '';
  }
}

function logoDataUri(logoUrl: string | undefined): string {
  if (!logoUrl) return '';
  try {
    const rel = logoUrl.replace(/^\/?uploads\//, '');
    // Try multiple candidate roots in order: env override, cwd/uploads,
    // monorepo root (two dirs up from dist/), and known absolute path.
    const candidates = [
      process.env.LOCAL_UPLOAD_DIR,
      path.join(process.cwd(), 'uploads'),
      // dist/modules/job-cards → up 5 levels → monorepo root → uploads
      path.join(__dirname, '..', '..', '..', '..', '..', 'uploads'),
      // src/modules/job-cards → same depth
      path.join(__dirname, '..', '..', '..', '..', '..', 'uploads'),
    ].filter(Boolean) as string[];
    for (const base of candidates) {
      const abs = path.resolve(base, rel);
      if (!abs.startsWith(path.resolve(base) + path.sep)) continue;
      if (fs.existsSync(abs)) {
        const buf = fs.readFileSync(abs);
        const ext = path.extname(abs).toLowerCase().replace('.', '') || 'png';
        const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : 'image/png';
        return `data:${mime};base64,${buf.toString('base64')}`;
      }
    }
    return '';
  } catch {
    return '';
  }
}

function groupItems(items: any[]): GroupedItem[] {
  return groupLineItemsByCategory(items);
}

function yn(present: boolean): string {
  return present ? 'Y' : 'N';
}

// Top-down car schematic SVG (landscape, front=right, rear=left).
// Panel zones are clearly demarcated for body damage marking.
const CAR_SVG = `<svg viewBox="0 0 340 180" width="100%" height="170"
     preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg"
     fill="none" stroke="#000" stroke-width="1.2" font-family="Arial,sans-serif">

  <!-- FRONT BUMPER (right) -->
  <rect x="278" y="62" width="24" height="56" rx="10" ry="10"/>

  <!-- REAR BUMPER (left) -->
  <rect x="38" y="62" width="24" height="56" rx="10" ry="10"/>

  <!-- MAIN BODY outline -->
  <rect x="62" y="42" width="216" height="96" rx="20" ry="20"/>

  <!-- BONNET (front section) -->
  <line x1="218" y1="42" x2="218" y2="138"/>

  <!-- BOOT (rear section) -->
  <line x1="120" y1="42" x2="120" y2="138"/>

  <!-- WINDSCREEN lines -->
  <line x1="218" y1="56" x2="244" y2="56"/>
  <line x1="218" y1="124" x2="244" y2="124"/>

  <!-- REAR WINDOW lines -->
  <line x1="96" y1="56" x2="120" y2="56"/>
  <line x1="96" y1="124" x2="120" y2="124"/>

  <!-- DOOR divider (front/rear doors) -->
  <line x1="168" y1="42" x2="168" y2="138"/>

  <!-- FRONT LEFT WHEEL -->
  <rect x="208" y="26" width="42" height="16" rx="4"/>
  <!-- FRONT RIGHT WHEEL -->
  <rect x="208" y="138" width="42" height="16" rx="4"/>

  <!-- REAR LEFT WHEEL -->
  <rect x="88" y="26" width="42" height="16" rx="4"/>
  <!-- REAR RIGHT WHEEL -->
  <rect x="88" y="138" width="42" height="16" rx="4"/>

  <!-- ZONE LABELS (inside body) -->
  <text x="254" y="92" font-size="7.5" stroke="none" fill="#333" text-anchor="middle">BONNET</text>
  <text x="144" y="92" font-size="7.5" stroke="none" fill="#333" text-anchor="middle">CABIN</text>
  <text x="91"  y="92" font-size="7.5" stroke="none" fill="#333" text-anchor="middle">BOOT</text>

  <!-- DIRECTION LABELS -->
  <text x="315" y="93" font-size="7.5" stroke="none" fill="#000" text-anchor="middle" font-weight="bold">FRONT</text>
  <text x="22"  y="93" font-size="7.5" stroke="none" fill="#000" text-anchor="middle" font-weight="bold">REAR</text>
  <text x="170" y="13" font-size="7.5" stroke="none" fill="#000" text-anchor="middle" font-weight="bold">L.H.S.</text>
  <text x="170" y="170" font-size="7.5" stroke="none" fill="#000" text-anchor="middle" font-weight="bold">R.H.S.</text>

</svg>`;

export function buildJobCardHtml(
  jc: any,
  company: Company,
): { body: string; headerTemplate: string; footerTemplate: string } {
  const cairoReg  = fontDataUri('Cairo-Regular.ttf');
  const cairoBold = fontDataUri('Cairo-Bold.ttf');
  const logoUri   = logoDataUri(company.logo);

  const claim    = jc.insuranceClaim ?? null;
  const customer = jc.customer ?? {};
  const v        = jc.vehicle ?? {};
  const persisted = (jc.receptionChecklist ?? {}) as Record<string, boolean>;

  const ownerName     = claim?.vehicleOwnerName ?? v.ownerName ?? '';
  const customerLabel = `${customer.name ?? ''}${customer.mobile ? ' / ' + customer.mobile : ''}`;
  const customerAddr  = (customer.address ?? '').replace(/\s*\n\s*/g, ', ').trim();

  const jobTypeText = jc.jobType
    ?? jc.insuranceClaim?.insuranceCompany?.alias
    ?? (jc.insuranceClaim ? 'INSURANCE' : 'WORKSHOP');

  const crNumber      = company.crNumber  ?? '1745930';
  const postalCode    = company.postalCode ?? '121';
  const country       = company.country    ?? 'SULTANATE OF OMAN';
  const gsm           = company.gsm1 ?? company.phone ?? '97761666';
  const poBox         = company.poBox  ?? '6';
  const phone         = company.phone  ?? company.gsm1 ?? '97761666';
  const companyNameEn = company.name   ?? 'KHATH ALSAHALA LLC';
  const footerAddrEn  = (company.address ?? 'SOUTH MABELA, MUSCAT - SULTANATE OF OMAN')
    .replace(/\s*\n\s*/g, ', ').trim();
  const footerAddrAr  = (company.addressArabic ?? 'المعبيلة الجنوبية - مسقط - سلطنة عمان').trim();

  const groups   = groupItems(jc.items ?? []);
  const totalQty = groups.reduce((acc, g) => acc + g.qty, 0);
  const grand    = Number(jc.grandTotal ?? groups.reduce((acc, g) => acc + g.amount, 0));

  const serviceRows = groups.map((g, i) => {
    const isLast = i === groups.length - 1;
    const details = g.details.length
      ? `<div class="grp-detail">${g.details.map(esc).join('<br>')}</div>`
      : '';
    return `
      <tr${isLast ? ' class="last-item-row"' : ''}>
        <td class="c-sn">${i + 1}.</td>
        <td class="c-desc">
          <div class="grp-title">${esc(g.label)}</div>
          ${details}
        </td>
        <td class="num">${fmt3(g.qty)}</td>
        <td class="num">---</td>
        <td class="num">${fmt3(g.amount)}</td>
      </tr>`;
  }).join('');

  // Date fields — all three are independent. docDate = document/created date;
  // recdDate = the manually-entered received date (blank until set); delDate =
  // the manually-entered expected delivery. recdDate/delDate come straight from
  // their own DB columns, never falling back to the document date.
  const docDate  = formatDateSlash(jc.date ?? jc.createdAt);
  const recdDate = formatDateSlash(jc.receivedDate);
  const delDate  = formatDateSlash(jc.expectedDelivery);

  const authorisation =
    'I hereby authorise the above repair work to be done with necessary materials and grant your ' +
    'employees permission to drive the above vehicle on the roads, and accept your terms and ' +
    'conditions for any work carried out in your workshop, details for which are provided on the ' +
    'invoice for this work, a copy of which is available on request. I also confirm that I have ' +
    `removed all items of value from the above vehicle and accept that ${esc(companyNameEn)} will not ` +
    'be held responsible for any subsequent loss.';

  const arabicTerms =
    'أقرّ بالموافقة على إجراء أعمال الإصلاح المذكورة أعلاه باستخدام المواد اللازمة، وأمنح موظفيكم ' +
    'الإذن بقيادة المركبة على الطرق، وأقبل الشروط والأحكام الخاصة بأي عمل يُنفَّذ في الورشة والمبيّنة ' +
    'في الفاتورة وتتوفّر نسخة منها عند الطلب. كما أؤكّد أنني أزلت جميع الأشياء الثمينة من المركبة، ' +
    'وأن خط السهالة ش.م.م غير مسؤولة عن أي فقدان لاحق.';

  // Running header + footer — rendered by Chromium's displayHeaderFooter so they
  // repeat on EVERY page of a multi-page job card. (CSS position:fixed does NOT
  // repeat reliably in this Chromium; the native template path does.)
  const headerTemplate = buildJobCardHeader({
    logoUri, companyNameEn, crNumber, postalCode, country, gsm,
    jcNumber: jc.number ?? '',
    docDate, recdDate, delDate, jobTypeText,
    customerLabel, customerAddr, ownerName,
    make: v.make ?? '',
    model: v.model ?? '',
    plate: v.plateNumber ?? '',
    year: v.year != null ? String(v.year) : '',
    chassis: v.chassisNumber ?? '',
    km: v.odometer != null ? String(v.odometer) : '',
    engine: v.engineNumber ?? '',
    claimNo: claim?.claimNumber ?? '',
    advisor: jc.serviceAdvisor?.name ?? '',
    chk: persisted,
  });
  const footerTemplate = buildRunningFooter({
    crNumber, poBox, phone, footerAddrEn, footerAddrAr,
  });

  const body = `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8" />
<title>Job Card — ${esc(jc.number ?? '')}</title>
<style>
  ${cairoReg  ? `@font-face { font-family:"Cairo"; font-weight:400; src:url("${cairoReg}")  format("truetype"); }` : ''}
  ${cairoBold ? `@font-face { font-family:"Cairo"; font-weight:700; src:url("${cairoBold}") format("truetype"); }` : ''}

  * { box-sizing: border-box; }
  /* min-height (not fixed height) so a short job card still fills one A4 page
     and pins the footer to the bottom, while a long one with many items grows
     and flows onto additional pages instead of clipping. */
  html, body { margin: 0; padding: 0; width: 210mm; }
  body {
    font-family: Arial, "Helvetica Neue", Helvetica, sans-serif;
    color: #000; font-size: 9px; line-height: 1.3;
    -webkit-print-color-adjust: exact; print-color-adjust: exact;
  }
  /* Normal block flow (NOT flexbox): a flex column with flex:1 children does
     not fragment cleanly across pages in Chromium — service rows overlapped the
     body-damage section on page 2. min-height keeps a short card looking full;
     a long one flows onto more pages with the repeating header/footer. */
  .page {
    text-transform: uppercase;
    width: 210mm; min-height: 194mm;
    padding: 3mm 7mm 3mm 7mm;
    background: #fff;
  }
  .ar, [lang="ar"] {
    font-family: "Cairo", "Noto Naskh Arabic", "Tajawal", "Segoe UI", sans-serif;
    direction: rtl; unicode-bidi: isolate; text-transform: none;
  }

  table { border-collapse: collapse; width: 100%; table-layout: fixed; }
  td, th { border: 1px solid #000; padding: 2px 4px; vertical-align: middle; }
  .noborder, .noborder td, .noborder th { border: 0 !important; }
  .label { font-weight: 700; white-space: nowrap; }
  .b { font-weight: 700; }
  .center { text-align: center; }
  .right  { text-align: right; }
  .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .upper { text-transform: uppercase; }

  /* ── HEADER ─────────────────────────────────────────── */
  .header { border: 0; margin-bottom: 3px; }
  .header td { border: 0; vertical-align: middle; padding: 0; }

  .hdr-left  { width: 27%; text-align: left;  line-height: 1.6; vertical-align: middle; font-size: 8.5px; }
  .hdr-right { width: 27%; line-height: 1.6; vertical-align: middle; font-size: 8.5px; direction: rtl; }
  .hdr-mid   { text-align: center; vertical-align: middle; padding: 0 4px; }

  /* Logo + company name side by side in center */
  .hdr-mid-inner {
    display: inline-flex; align-items: center; justify-content: center; gap: 10px;
  }
  .hdr-mid-inner img { width: 82px; height: 82px; object-fit: contain; flex-shrink: 0; }
  .hdr-mid-text { text-align: center; }
  .hdr-mid-text .en-name { font-size: 18px; font-weight: 700; letter-spacing: .5px; white-space: nowrap; line-height: 1.2; }
  .hdr-mid-text .ar-name { font-size: 17px; font-weight: 700; line-height: 1.2; }
  .hdr-mid-text .en-sub  { font-size: 7.5px; letter-spacing: .3px; margin-top: 4px; }
  .hdr-mid-text .ar-sub  { font-size: 9.5px; margin-top: 1px; }
  .hdr-right .hdr-row { display: flex; align-items: center; gap: 4px; }

  /* ── JOB CARD TITLE ──────────────────────────────────── */
  .jc-banner {
    background: #1a1a2e; color: #fff;
    text-align: center; font-size: 17px; font-weight: 700;
    letter-spacing: 4px; padding: 5px 0;
    border: 2px solid #1a1a2e;
  }
  .jc-sub-bar {
    border: 1px solid #000; border-top: 0; border-bottom: 0;
    padding: 3px 8px; font-weight: 700; font-size: 9px;
    background: #f5f5f5;
  }

  /* ── METADATA TABLE ──────────────────────────────────── */
  .meta td { height: 17px; }
  .meta .label { background: #f0f0f0; width: 16%; font-size: 8px; }
  .meta .val   { width: 34%; }

  /* ── RECEPTION CHECKLIST ─────────────────────────────── */
  .checklist td { text-align: center; }
  .checklist .clabel { font-weight: 700; text-align: left; background: #f0f0f0; font-size: 8px; }

  /* ── SECTION PARTITION ───────────────────────────────── */
  .section-header {
    background: #2c3e50; color: #fff;
    font-weight: 700; font-size: 9px; letter-spacing: 1px;
    padding: 3px 8px;
    border: 1px solid #000; border-top: 0; border-bottom: 0;
  }

  /* ── SERVICE TABLE ───────────────────────────────────── */
  .service-wrap { }
  .service { }
  .service th {
    background: #2c3e50; color: #fff;
    font-weight: 700; text-align: center;
    padding: 4px 4px; font-size: 8.5px;
  }
  .service td { height: 18px; vertical-align: top; }
  .service .c-sn   { text-align: center; }
  .service .c-desc { text-align: left; }
  .service .num    { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .service .grp-title  { font-weight: 700; }
  .service .grp-detail { font-size: 8px; line-height: 1.35; padding-left: 10px; }
  .service .total-row td { font-weight: 700; background: #f0f0f0; vertical-align: middle; }

  /* ── PAGINATION SAFETY ───────────────────────────────────
     When items overflow one page, keep individual rows and the lower blocks
     whole rather than slicing them across the page boundary. */
  .service thead { display: table-header-group; }
  .service tr   { page-break-inside: avoid; break-inside: avoid; }
  /* Body-damage report THROUGH the customer-signature block stays on ONE page:
     if it doesn't fit after the items, the whole block moves to the next page. */
  .damage-block { page-break-inside: avoid; break-inside: avoid; }
  .section-header { page-break-after: avoid; }

  /* ── BODY DAMAGE REPORT ──────────────────────────────── */
  .bd-header {
    background: #2c3e50; color: #fff;
    font-weight: 700; font-size: 8.5px; text-align: center;
    padding: 4px; border: 1px solid #000; border-top: 0;
  }
  .bd-body { display: flex; border: 1px solid #000; border-top: 0; }
  .bd-diagram { width: 50%; border-right: 1px solid #000; padding: 4px 6px;
                display: flex; flex-direction: column; align-items: center; justify-content: flex-start; }
  .bd-advisor { font-size: 8px; font-weight: 700; text-align: center; padding: 2px 0 4px; }
  .bd-terms   { width: 50%; padding: 5px 8px; display: flex; flex-direction: column; }
  .bd-terms .en-terms    { font-size: 8px; line-height: 1.5; text-align: justify; }
  .bd-terms .ar-heading  { font-weight: 700; font-size: 9px; margin: 4px 0 2px; text-align: right; }
  .bd-terms .ar-terms    { font-size: 8px; line-height: 1.6; text-align: justify; }

  /* Stamp / signature area — minimum 5 cm */
  .stamp-area {
    border: 1px solid #000; border-top: 0;
    min-height: 50mm;
    display: flex; align-items: flex-end;
    padding: 4px 8px;
    font-size: 8px;
  }
  .stamp-area .sign-block {
    display: flex; width: 100%; justify-content: space-between; align-items: flex-end;
  }
  .stamp-area .sign-col {
    width: 44%; border-top: 1px solid #000; padding-top: 3px; text-align: center; font-size: 8px;
  }

  /* ── FOOTER ──────────────────────────────────────────── */
  .footer { margin-top: 5px; }
  .footer td { border: 1px solid #000; padding: 3px 6px; width: 50%;
               vertical-align: top; line-height: 1.6; }
  .footer .f-ar { text-align: right; }

  /* Margins are supplied by page.pdf() so Chromium reserves space for the
     repeating header/footer; keep @page free of a conflicting margin. */
  @page { size: A4; }
</style>
</head>
<body>
<div class="page">

  <!-- Letterhead + JOB CARD title + metadata + reception checklist all live in
       the repeating page header so they appear on every page. -->

  <!-- ═══ SERVICE REQUESTED ═══ -->
  <div class="service-wrap">
    <div class="section-header">SERVICE REQUESTED</div>
    <table class="service">
      <colgroup>
        <col style="width:5%">
        <col style="width:59%">
        <col style="width:10%">
        <col style="width:10%">
        <col style="width:16%">
      </colgroup>
      <thead>
        <tr>
          <th class="c-sn">S.N.</th>
          <th class="c-desc">SERVICE REQUESTED</th>
          <th class="c-qty num">QTY.</th>
          <th class="c-unit num">UNIT</th>
          <th class="c-est num">ESTIMATE R.O.</th>
        </tr>
      </thead>
      <tbody>
        ${serviceRows}
        <tr class="total-row">
          <td class="c-sn"></td>
          <td class="right b">GRAND TOTAL</td>
          <td class="num">${fmt3(totalQty)}</td>
          <td class="num">N.A.</td>
          <td class="num">${fmt3(grand)}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- ═══ BODY DAMAGE REPORT + SIGNATURE — kept together on one page ═══ -->
  <div class="damage-block">
    <div class="bd-header">BODY DAMAGE REPORT</div>
    <div class="bd-body">
      <div class="bd-diagram">
        ${CAR_SVG}
        ${jc.serviceAdvisor?.name ? `<div class="bd-advisor">SERVICE ADVISOR : ${esc(jc.serviceAdvisor.name)}</div>` : ''}
      </div>
      <div class="bd-terms">
        <div class="en-terms upper">${esc(authorisation)}</div>
        <div class="ar-heading ar" lang="ar" dir="rtl">الشروط والأحكام</div>
        <div class="ar-terms ar" lang="ar" dir="rtl">${esc(arabicTerms)}</div>
      </div>
    </div>
    <div class="stamp-area">
      <div class="sign-block">
        <div class="sign-col">CUSTOMER SIGNATURE${jc.customerSignedAt ? ' : ' + esc(formatDateSlash(jc.customerSignedAt)) : ''}</div>
        <div class="sign-col">SERVICE ADVISOR / STAMP</div>
      </div>
    </div>
  </div>

</div>
</body>
</html>`;

  return { body, headerTemplate, footerTemplate };
}

/** Big company letterhead strip (logo + bilingual name + contacts) shared by
 *  the Job Card and Vehicle Inspection Report repeating headers. Plain inline
 *  styles only — Chromium renders header/footer templates in an isolated
 *  context that does NOT inherit the document's <style> or @font-face. */
export function buildLetterheadStrip(c: {
  logoUri: string;
  companyNameEn: string;
  crNumber: string;
  postalCode: string;
  country: string;
  gsm: string;
}): string {
  return `<table style="width:100%; border-collapse:collapse;">
    <tr>
      <td style="width:25%; text-align:left; font-size:9px; line-height:1.5; vertical-align:middle;">
        <div>C.R. NO. : ${esc(c.crNumber)}</div>
        <div>POSTAL CODE : ${esc(c.postalCode)}</div>
        <div>${esc(c.country).toUpperCase()}</div>
        <div>GSM : ${esc(c.gsm)}</div>
      </td>
      <td style="text-align:center; vertical-align:middle;">
        <table style="margin:0 auto; border-collapse:collapse;"><tr>
          ${c.logoUri ? `<td style="vertical-align:middle; padding-right:10px;"><img src="${c.logoUri}" style="width:76px; height:76px; object-fit:contain;" /></td>` : ''}
          <td style="text-align:center; vertical-align:middle;">
            <div style="font-size:20px; font-weight:bold; letter-spacing:.5px; white-space:nowrap;">${esc(c.companyNameEn)}</div>
            <div style="font-size:18px; font-weight:bold; text-transform:none;" dir="rtl">${esc(KAS_NAME_AR)}</div>
            <div style="font-size:8.5px;">${esc(KAS_SUBTITLE_EN)}</div>
            <div style="font-size:10px; text-transform:none;" dir="rtl">${esc(KAS_SUBTITLE_AR)}</div>
          </td>
        </tr></table>
      </td>
      <td style="width:25%; text-align:right; font-size:9px; line-height:1.5; vertical-align:middle; direction:rtl; text-transform:none;" dir="rtl">
        <div>س.ت : ${esc(arDigits(c.crNumber))}</div>
        <div>الرمز البريدي : ${esc(arDigits(c.postalCode))}</div>
        <div>سلطنة عمان</div>
        <div>نقال : ${esc(arDigits(c.gsm))}</div>
      </td>
    </tr>
  </table>`;
}

/** Full repeating Job Card header: letterhead + JOB CARD banner + number bar +
 *  the customer/vehicle metadata table + reception checklist — i.e. the whole
 *  upper section, repeated on every page. */
function buildJobCardHeader(d: {
  logoUri: string; companyNameEn: string; crNumber: string; postalCode: string; country: string; gsm: string;
  jcNumber: string; docDate: string; recdDate: string; delDate: string; jobTypeText: string;
  customerLabel: string; customerAddr: string; ownerName: string;
  make: string; model: string; plate: string; year: string; chassis: string; km: string; engine: string; claimNo: string;
  advisor: string; chk: Record<string, boolean>;
}): string {
  const yn = (b: boolean) => (b ? 'Y' : 'N');
  const cell = 'border:1px solid #000; padding:2px 4px; vertical-align:middle;';
  const lab = `${cell} font-weight:700; white-space:nowrap; background:#f0f0f0; font-size:8px;`;
  const val = `${cell} font-size:8.5px;`;
  return `<div style="font-family:Arial,'Helvetica Neue',sans-serif; width:100%; font-size:8.5px; padding:1.5mm 7mm 0; color:#000; text-transform:uppercase; -webkit-print-color-adjust:exact; print-color-adjust:exact;">
  ${buildLetterheadStrip(d)}
  <div style="background:#1a1a2e; color:#fff; text-align:center; font-size:17px; font-weight:bold; letter-spacing:4px; padding:5px 0; margin-top:2px;">JOB CARD</div>
  <div style="border:1px solid #000; border-top:0; padding:3px 8px; font-weight:bold; font-size:9px; background:#f5f5f5;">JOB CARD NO. : ${esc(d.jcNumber)}</div>
  <table style="width:100%; border-collapse:collapse;">
    <tr>
      <td style="${lab} width:16%;">DATE</td><td style="${val} width:34%;">${esc(d.docDate)}</td>
      <td style="${lab} width:16%;">JOB TYPE</td><td style="${val} width:34%;">${esc(d.jobTypeText)}</td>
    </tr>
    <tr>
      <td style="${lab}">RECD. DATE</td><td style="${val}">${esc(d.recdDate)}</td>
      <td style="${lab}">DEL. DATE</td><td style="${val}">${esc(d.delDate)}</td>
    </tr>
    <tr>
      <td style="${lab}">CUSTOMER NAME / MOB.</td><td style="${val}" colspan="3">${esc(d.customerLabel)}</td>
    </tr>
    <tr>
      <td style="${lab}">ADDRESS</td><td style="${val}" colspan="3">${esc(d.customerAddr)}</td>
    </tr>
    <tr>
      <td style="${lab}">USER</td><td style="${val}" colspan="3">${esc(d.ownerName)}</td>
    </tr>
    <tr>
      <td style="${lab}">MAKE</td><td style="${val}">${esc(d.make)}</td>
      <td style="${lab}">REG. NO.</td><td style="${val}">${esc(d.plate)}</td>
    </tr>
    <tr>
      <td style="${lab}">MODEL</td><td style="${val}">${esc(d.model)}</td>
      <td style="${lab}">YEAR</td><td style="${val}">${esc(d.year)}</td>
    </tr>
    <tr>
      <td style="${lab}">CHASSIS NO.</td><td style="${val}">${esc(d.chassis)}</td>
      <td style="${lab}">K.M.</td><td style="${val}">${esc(d.km)}</td>
    </tr>
    <tr>
      <td style="${lab}">ENGINE NO.</td><td style="${val}">${esc(d.engine)}</td>
      <td style="${lab}">CLAIM NO.</td><td style="${val}">${esc(d.claimNo)}</td>
    </tr>
  </table>
  <table style="width:100%; border-collapse:collapse;">
    <tr>
      <td style="${lab} width:14%; text-align:left;" rowspan="2">RECEPTION<br>CHECKLIST</td>
      <td style="${lab} width:9%;">JACK</td><td style="${cell} width:5%; text-align:center;">${yn(!!d.chk.jack)}</td>
      <td style="${lab} width:9%;">TOOL BOX</td><td style="${cell} width:5%; text-align:center;">${yn(!!d.chk.toolBox)}</td>
      <td style="${lab} width:10%;">SP. WHEEL</td><td style="${cell} width:5%; text-align:center;">${yn(!!d.chk.spareWheel)}</td>
      <td style="${lab} width:9%;">WIPERS</td><td style="${cell} width:5%; text-align:center;">${yn(!!d.chk.wipers)}</td>
      <td style="${lab} width:11%;">CIG. LIGHTER</td><td style="${cell} width:5%; text-align:center;">${yn(!!d.chk.lighter)}</td>
    </tr>
    <tr>
      <td style="${lab}">RADIO / CASS.</td><td style="${cell} text-align:center;">${yn(!!d.chk.radio)}</td>
      <td style="${lab}">WHEEL CAPS</td><td style="${cell} text-align:center;">${yn(!!d.chk.wheelCaps)}</td>
      <td style="${lab}">MATTING</td><td style="${cell} text-align:center;">${yn(!!d.chk.matting)}</td>
      <td style="${lab}">ANTENNA</td><td style="${cell} text-align:center;">${yn(!!d.chk.antenna)}</td>
      <td style="${lab}">ADVISOR</td><td style="${cell} text-align:center;">${esc(d.advisor)}</td>
    </tr>
  </table>
</div>`;
}

/** Company contact strip used as the repeating page footer, with page numbers. */
function buildRunningFooter(f: {
  crNumber: string;
  poBox: string;
  phone: string;
  footerAddrEn: string;
  footerAddrAr: string;
}): string {
  return `<div style="font-family:Arial,'Helvetica Neue',sans-serif; width:100%; padding:0 7mm; color:#000; -webkit-print-color-adjust:exact; print-color-adjust:exact;">
  <table style="width:100%; border-collapse:collapse; font-size:7.5px;">
    <tr>
      <td style="width:50%; border:1px solid #000; padding:2.5px 6px; vertical-align:top; line-height:1.45; text-transform:uppercase;">
        <div>C.R. NO : ${esc(f.crNumber)} - P.O. BOX : ${esc(f.poBox)} - TEL : ${esc(f.phone)}</div>
        <div>ADDRESS : ${esc(f.footerAddrEn)}</div>
      </td>
      <td style="width:50%; border:1px solid #000; padding:2.5px 6px; vertical-align:top; text-align:right; line-height:1.55; direction:rtl;" dir="rtl">
        <div>س.ت : ${esc(arDigits(f.crNumber))} - ص.ب : ${esc(arDigits(f.poBox))} - ت : ${esc(arDigits(f.phone))}</div>
        <div>العنوان: ${esc(f.footerAddrAr)}</div>
      </td>
    </tr>
  </table>
  <div style="text-align:center; font-size:6.5px; color:#555; padding-top:1.5px;">Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>
</div>`;
}

// Reuse one browser across requests — launching Chromium per PDF is slow.
let browserPromise: Promise<any> | null = null;

async function getBrowser(): Promise<any> {
  if (!browserPromise) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { chromium } = require('playwright') as typeof import('playwright');
    browserPromise = chromium.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
    browserPromise.catch(() => { browserPromise = null; });
  }
  return browserPromise;
}

export async function renderJobCardPdfHtml(jc: any, company: Company): Promise<Buffer> {
  const { body, headerTemplate, footerTemplate } = buildJobCardHtml(jc, company);
  const browser = await getBrowser();
  const page = await browser.newPage();
  try {
    await page.setContent(body, { waitUntil: 'load', timeout: 60000 });
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate,
      footerTemplate,
      // Reserve space for the full repeating header (letterhead + JOB CARD title
      // + metadata + reception checklist) on top and the footer on the bottom.
      margin: { top: '85mm', bottom: '18mm', left: '0', right: '0' },
      timeout: 120000,
    });
    return pdf;
  } finally {
    await page.close();
  }
}
