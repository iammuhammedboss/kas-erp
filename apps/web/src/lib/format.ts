/** Locale + currency formatting utilities. Defaults to OMR (3 decimals). */

function detectLocale(): string {
  if (typeof document === 'undefined') return 'en';
  const m = document.cookie.match(/(?:^|; )locale=([^;]*)/);
  return m ? decodeURIComponent(m[1]) : 'en';
}

const numberFmt = (locale = detectLocale()) =>
  new Intl.NumberFormat(locale === 'ar' ? 'ar-OM' : 'en-OM', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });

const intFmt = (locale = detectLocale()) =>
  new Intl.NumberFormat(locale === 'ar' ? 'ar-OM' : 'en-OM');

export function fmtOmr(n: number | string | null | undefined) {
  const v = Number(n ?? 0);
  if (!Number.isFinite(v)) return '— OMR';
  return `${numberFmt().format(v)} OMR`;
}

export function fmtNum(n: number | string | null | undefined) {
  const v = Number(n ?? 0);
  if (!Number.isFinite(v)) return '—';
  return intFmt().format(v);
}

export function fmtDate(d: string | Date | null | undefined) {
  if (!d) return '—';
  const locale = detectLocale() === 'ar' ? 'ar-OM' : 'en-GB';
  try {
    return new Date(d).toLocaleDateString(locale, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    });
  } catch {
    return new Date(d).toDateString();
  }
}

export function fmtDateTime(d: string | Date | null | undefined) {
  if (!d) return '—';
  const locale = detectLocale() === 'ar' ? 'ar-OM' : 'en-GB';
  return new Date(d).toLocaleString(locale, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Centralised API origin so we don't sprinkle `process.env.NEXT_PUBLIC_API_URL ?? '...'`. */
export const API_ORIGIN =
  (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_API_URL) || '';

// Same-origin paths that are reverse-proxied to the API by Next.js rewrites
// (see next.config.mjs). Keeping these relative lets <img>/links work whether
// the deployment is single-origin (nginx) or split-origin (NEXT_PUBLIC_API_URL).
const SAME_ORIGIN_PREFIXES = ['/uploads/', '/api/'];

export function withApi(path?: string | null) {
  if (!path) return '';
  if (/^https?:\/\//.test(path)) return path;
  if (SAME_ORIGIN_PREFIXES.some((p) => path.startsWith(p))) return path;
  return API_ORIGIN + path;
}
