import path from 'path';
import fs from 'fs';
import { formatDateSlash } from '../../common/pdf/doc-layout';
import { buildLetterheadStrip } from '../job-cards/job-card.html-pdf';

const FONT_DIR = path.join(__dirname, '..', '..', 'assets', 'fonts');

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
    const candidates = [
      process.env.LOCAL_UPLOAD_DIR,
      path.join(process.cwd(), 'uploads'),
      path.join(__dirname, '..', '..', '..', '..', '..', 'uploads'),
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

function photoDataUri(fileUrl: string | null | undefined): string {
  if (!fileUrl) return '';
  try {
    const rel = fileUrl.replace(/^\/?uploads\//, '');
    const candidates = [
      process.env.LOCAL_UPLOAD_DIR,
      path.join(process.cwd(), 'uploads'),
      path.join(__dirname, '..', '..', '..', '..', '..', 'uploads'),
    ].filter(Boolean) as string[];
    for (const base of candidates) {
      const abs = path.resolve(base, rel);
      if (!abs.startsWith(path.resolve(base) + path.sep)) continue;
      if (fs.existsSync(abs)) {
        const buf = fs.readFileSync(abs);
        return `data:image/jpeg;base64,${buf.toString('base64')}`;
      }
    }
    return '';
  } catch {
    return '';
  }
}

function prettyCategory(c: string | null | undefined): string {
  if (!c) return 'PHOTO';
  return c
    .split('_')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w))
    .join(' ');
}

interface GridConfig {
  cols: number;
  imgHeight: number;
}

function gridConfig(imageSize: 'small' | 'medium' | 'large'): GridConfig {
  if (imageSize === 'small') return { cols: 3, imgHeight: 160 };
  if (imageSize === 'large') return { cols: 1, imgHeight: 340 };
  return { cols: 2, imgHeight: 220 };
}

function buildPhotoGrid(photos: any[], grid: GridConfig, emptyMessage: string): string {
  if (!photos.length) {
    return `<div class="no-images">${esc(emptyMessage)}</div>`;
  }
  const cells = photos.map((p) => {
    // Use the 800px preview (≈60 KB), NOT the full-resolution original
    // (≈1 MB). Inlining dozens of originals as base64 produced a multi-MB
    // HTML document that took Chromium 100s+ to render — the report would
    // appear to "load forever" and the browser would give up. The preview is
    // far larger than any grid cell needs, so quality is unaffected.
    const uri = photoDataUri(p.previewUrl ?? p.fileUrl);
    const caption = prettyCategory(p.category) + (p.notes ? ' — ' + p.notes : '');
    return `
      <div class="photo-cell">
        ${uri
          ? `<img src="${uri}" alt="${esc(caption)}" style="max-height:${grid.imgHeight}px" />`
          : `<div class="photo-placeholder" style="height:${grid.imgHeight}px">No Image</div>`}
        <div class="photo-caption">${esc(caption)}</div>
      </div>`;
  }).join('');
  return `<div class="photo-grid" style="grid-template-columns: repeat(${grid.cols}, 1fr)">${cells}</div>`;
}

export interface VehicleReportHtmlOpts {
  title?: string;
  date?: Date;
  section?: 'before' | 'after' | 'both';
  imageSize?: 'small' | 'medium' | 'large';
}

export async function renderVehicleReportPdfHtml(
  vehicle: any,
  photos: any[],
  company: any,
  opts: VehicleReportHtmlOpts,
): Promise<Buffer> {
  const section = opts.section ?? 'both';
  const imageSize = opts.imageSize ?? 'medium';
  const grid = gridConfig(imageSize);

  const cairoReg  = fontDataUri('Cairo-Regular.ttf');
  const cairoBold = fontDataUri('Cairo-Bold.ttf');
  const logoUri   = logoDataUri(company.logo);

  const title = (opts.title?.trim() || 'VEHICLE INSPECTION REPORT').toUpperCase();
  const dateStr = formatDateSlash(opts.date ?? new Date());

  const crNumber   = company.crNumber  ?? '';
  const poBox      = company.poBox     ?? '';
  const phone      = company.phone ?? company.gsm1 ?? '';
  const postalCode = company.postalCode ?? '';
  const country    = company.country ?? 'SULTANATE OF OMAN';
  const gsm        = company.gsm1 ?? company.phone ?? '';
  const companyNameEn = company.name   ?? '';
  const footerAddrEn  = (company.address ?? '').replace(/\s*\n\s*/g, ', ').trim();
  const footerAddrAr  = (company.addressArabic ?? '').trim();

  const v = vehicle ?? {};
  const ownerName = v.customer?.name ?? v.ownerName ?? '';

  const beforePhotos = photos.filter((p) => p.category === 'BEFORE_REPAIR');
  const afterPhotos  = photos.filter((p) => p.category === 'AFTER_REPAIR');
  const otherPhotos  = photos.filter((p) => p.category !== 'BEFORE_REPAIR' && p.category !== 'AFTER_REPAIR');

  // Running header + footer — repeated on every page via Chromium's
  // displayHeaderFooter (CSS position:fixed does not repeat reliably here).
  // Uses the SAME big company letterhead as the Job Card, plus the report
  // title banner and the vehicle-info table, so the full header repeats on
  // every page of a multi-page photo album.
  const cell = 'border:1px solid #000; padding:2px 4px; vertical-align:middle;';
  const lab = `${cell} font-weight:700; white-space:nowrap; background:#f0f0f0; font-size:8px;`;
  const val = `${cell} font-size:8.5px;`;
  const headerTemplate = `<div style="font-family:Arial,'Helvetica Neue',sans-serif; width:100%; font-size:8.5px; padding:1.5mm 7mm 0; color:#000; text-transform:uppercase; -webkit-print-color-adjust:exact; print-color-adjust:exact;">
  ${buildLetterheadStrip({ logoUri, companyNameEn, crNumber, postalCode, country, gsm })}
  <div style="background:#1a1a2e; color:#fff; text-align:center; font-size:15px; font-weight:bold; letter-spacing:3px; padding:5px 0; margin-top:2px;">${esc(title)}</div>
  <table style="width:100%; border-collapse:collapse;">
    <tr>
      <td style="${lab} width:18%;">OWNER / CUSTOMER</td><td style="${val} width:32%;">${esc(ownerName)}</td>
      <td style="${lab} width:18%;">PLATE NO.</td><td style="${val} width:32%;">${esc(v.plateNumber ?? '')}</td>
    </tr>
    <tr>
      <td style="${lab}">MAKE</td><td style="${val}">${esc(v.make ?? '')}</td>
      <td style="${lab}">MODEL</td><td style="${val}">${esc(v.model ?? '')}</td>
    </tr>
    <tr>
      <td style="${lab}">CHASSIS NO.</td><td style="${val}">${esc(v.chassisNumber ?? '')}</td>
      <td style="${lab}">YEAR</td><td style="${val}">${esc(v.year != null ? String(v.year) : '')}</td>
    </tr>
    <tr>
      <td style="${lab}">COLOR</td><td style="${val}">${esc(v.color ?? '')}</td>
      <td style="${lab}">DATE</td><td style="${val}">${esc(dateStr)}</td>
    </tr>
  </table>
</div>`;

  const footerTemplate = `<div style="font-family:Arial,'Helvetica Neue',sans-serif; width:100%; padding:0 7mm; color:#000; font-size:8px; -webkit-print-color-adjust:exact; print-color-adjust:exact;">
  <table style="width:100%; border-collapse:collapse;">
    <tr>
      <td style="width:50%; border:1px solid #000; padding:3px 6px; vertical-align:top; line-height:1.5; text-transform:uppercase;">
        <div>C.R. NO : ${esc(crNumber)} - P.O. BOX : ${esc(poBox)} - TEL : ${esc(phone)}</div>
        <div>ADDRESS : ${esc(footerAddrEn)}</div>
      </td>
      <td style="width:50%; border:1px solid #000; padding:3px 6px; vertical-align:top; text-align:right; line-height:1.6; direction:rtl;" dir="rtl">
        <div>العنوان: ${esc(footerAddrAr)}</div>
      </td>
    </tr>
  </table>
  <div style="text-align:center; font-size:6.5px; color:#555; padding-top:1.5px;">Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>
</div>`;

  let sectionsHtml = '';

  if (section === 'before' || section === 'both') {
    sectionsHtml += `
      <div class="section-banner before-banner">BEFORE REPAIR</div>
      ${buildPhotoGrid(beforePhotos, grid, 'No before-repair images.')}`;
  }

  if (section === 'after' || section === 'both') {
    sectionsHtml += `
      <div class="section-banner after-banner">AFTER REPAIR</div>
      ${buildPhotoGrid(afterPhotos, grid, 'No after-repair images.')}`;
  }

  if (section === 'both' && otherPhotos.length > 0) {
    sectionsHtml += `
      <div class="section-banner other-banner">OTHER PHOTOS</div>
      ${buildPhotoGrid(otherPhotos, grid, 'No other images.')}`;
  }

  const html = `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8" />
<title>${esc(title)}</title>
<style>
  ${cairoReg  ? `@font-face { font-family:"Cairo"; font-weight:400; src:url("${cairoReg}")  format("truetype"); }` : ''}
  ${cairoBold ? `@font-face { font-family:"Cairo"; font-weight:700; src:url("${cairoBold}") format("truetype"); }` : ''}

  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; width: 210mm; }
  body {
    font-family: Arial, "Helvetica Neue", Helvetica, sans-serif;
    color: #000; font-size: 9px; line-height: 1.3;
    -webkit-print-color-adjust: exact; print-color-adjust: exact;
  }
  .page {
    text-transform: uppercase;
    width: 210mm;
    padding: 3mm 7mm 3mm 7mm;
    background: #fff;
    display: flex; flex-direction: column;
  }
  .ar, [lang="ar"] {
    font-family: "Cairo", "Noto Naskh Arabic", "Tajawal", "Segoe UI", sans-serif;
    direction: rtl; unicode-bidi: isolate; text-transform: none;
  }

  table { border-collapse: collapse; width: 100%; table-layout: fixed; }
  td, th { border: 1px solid #000; padding: 2px 4px; vertical-align: middle; }
  .label { font-weight: 700; white-space: nowrap; background: #f0f0f0; font-size: 8px; }

  /* ── HEADER ─────────────────────────────────────────── */
  .header { border: 0; margin-bottom: 3px; }
  .header td { border: 0; vertical-align: middle; padding: 0; }

  .hdr-left  { width: 27%; text-align: left;  line-height: 1.6; vertical-align: middle; font-size: 8.5px; }
  .hdr-right { width: 27%; line-height: 1.6; vertical-align: middle; font-size: 8.5px; direction: rtl; }
  .hdr-mid   { text-align: center; vertical-align: middle; padding: 0 4px; }

  .hdr-mid-inner {
    display: inline-flex; align-items: center; justify-content: center; gap: 10px;
  }
  .hdr-mid-inner img { width: 62px; height: 62px; object-fit: contain; flex-shrink: 0; }
  .hdr-mid-text { text-align: center; }
  .hdr-mid-text .en-name { font-size: 18px; font-weight: 700; letter-spacing: .5px; white-space: nowrap; line-height: 1.2; }
  .hdr-mid-text .ar-name { font-size: 17px; font-weight: 700; line-height: 1.2; }
  .hdr-mid-text .en-sub  { font-size: 7.5px; letter-spacing: .3px; margin-top: 4px; }

  /* ── TITLE BANNER ────────────────────────────────────── */
  .title-banner {
    background: #1a1a2e; color: #fff;
    text-align: center; font-size: 15px; font-weight: 700;
    letter-spacing: 3px; padding: 5px 0;
    border: 2px solid #1a1a2e;
    margin-bottom: 0;
  }

  /* ── VEHICLE INFO TABLE ──────────────────────────────── */
  .vehicle-info { margin-bottom: 6px; }
  .vehicle-info td { height: 17px; }
  .vehicle-info .val { width: 34%; }

  /* ── SECTION BANNERS ─────────────────────────────────── */
  .section-banner {
    font-weight: 700; font-size: 11px; letter-spacing: 2px;
    text-align: center; padding: 6px 0;
    margin: 8px 0 4px;
    border-radius: 2px;
  }
  .before-banner { background: #1a5276; color: #fff; }
  .after-banner  { background: #145a32; color: #fff; }
  .other-banner  { background: #4a4a4a; color: #fff; }
  /* never strand a section banner alone at the foot of a page */
  .section-banner { page-break-after: avoid; break-after: avoid; }

  /* ── PHOTO GRID ──────────────────────────────────────── */
  .photo-grid {
    display: grid;
    gap: 8px;
    margin-bottom: 8px;
    align-items: start;
  }
  .photo-cell {
    border: 1px solid #ccc;
    padding: 4px;
    display: flex; flex-direction: column; align-items: center;
    background: #fafafa;
    /* keep an image + its caption together when the album spills onto
       additional pages — never slice a photo across a page boundary. */
    page-break-inside: avoid; break-inside: avoid;
  }
  .photo-cell img {
    /* show the photo in its ACTUAL uploaded aspect ratio — never crop or
       letterbox-stretch. max-width/max-height bound it to the cell; width/height
       auto keep the true proportions (portrait stays portrait, etc.). */
    max-width: 100%;
    width: auto;
    height: auto;
    object-fit: contain;
    display: block;
  }
  .photo-placeholder {
    width: 100%;
    display: flex; align-items: center; justify-content: center;
    background: #eee; color: #999; font-size: 9px;
  }
  .photo-caption {
    font-size: 8px; font-weight: 700; text-align: center;
    margin-top: 3px; width: 100%;
  }
  .no-images {
    text-align: center; color: #666; font-size: 9px;
    padding: 16px 0; font-style: italic;
  }

  /* ── FOOTER ──────────────────────────────────────────── */
  .footer { margin-top: 8px; }
  .footer td { border: 1px solid #000; padding: 3px 6px; width: 50%; vertical-align: top; line-height: 1.6; }
  .footer .f-ar { text-align: right; }

  /* Margins come from page.pdf() so Chromium reserves the repeating
     header/footer band; keep @page free of a conflicting margin. */
  @page { size: A4; }
</style>
</head>
<body>
<div class="page">

  <!-- Letterhead + title banner + vehicle-info table live in the repeating
       page header so they appear on every page of the album. -->

  <!-- ═══ PHOTO SECTIONS ═══ -->
  ${sectionsHtml}

</div>
</body>
</html>`;

  const browser = await getBrowser();
  const page = await browser.newPage();
  try {
    // 'load' (not 'networkidle') — all images are inlined data URIs, so there
    // is no network to idle-wait on; 'load' fires as soon as they decode.
    await page.setContent(html, { waitUntil: 'load', timeout: 60000 });
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate,
      footerTemplate,
      // Reserve space for the full repeating header (letterhead + title +
      // vehicle-info table) on top and the footer on the bottom of every page.
      margin: { top: '54mm', bottom: '18mm', left: '0', right: '0' },
      timeout: 120000,
    });
    return pdf;
  } finally {
    await page.close();
  }
}

let browserPromise: Promise<any> | null = null;

function getBrowser(): Promise<any> {
  if (!browserPromise) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { chromium } = require('playwright') as typeof import('playwright');
    browserPromise = chromium.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
    browserPromise.catch(() => { browserPromise = null; });
  }
  return browserPromise;
}
