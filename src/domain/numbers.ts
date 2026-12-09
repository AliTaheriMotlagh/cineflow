const FA = '۰۱۲۳۴۵۶۷۸۹';
const AR = '٠١٢٣٤٥٦٧٨٩';

/** Converts Persian/Arabic digits and separators to plain ASCII ("۱٬۲۵۰٫۵" → "1250.5"). */
export function normalizeDigits(s: string): string {
  return s
    .replace(/[۰-۹]/g, (c) => String(FA.indexOf(c)))
    .replace(/[٠-٩]/g, (c) => String(AR.indexOf(c)))
    .replace(/[٬،,\s]/g, '')
    .replace(/٫/g, '.');
}

/** Parses user input in any digit system; returns NaN for empty/invalid. Allows a leading minus. */
export function parseNumber(s: string): number {
  const t = normalizeDigits(s);
  if (!t || !/^-?\d*\.?\d*$/.test(t) || t === '-' || t === '.') return NaN;
  return Number(t);
}

export const toPersianDigits = (s: string | number) => String(s).replace(/\d/g, (d) => FA[Number(d)]);

/** Groups thousands with commas (or Persian ٬ separators and digits in Persian). */
export function groupDigits(n: number, lang: 'en' | 'fa' = 'en', maxFraction = 2): string {
  if (!Number.isFinite(n)) return '';
  return new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: maxFraction }).format(n);
}

/**
 * Formats raw typing while preserving an in-progress decimal point,
 * e.g. "1250000" → "1,250,000" and "12." stays "12.".
 */
export function formatTyping(raw: string, lang: 'en' | 'fa' = 'en'): string {
  const t = normalizeDigits(raw);
  if (!t) return '';
  const neg = t.startsWith('-');
  const [int, frac] = t.replace('-', '').split('.');
  const intFmt = int ? groupDigits(Number(int), lang, 0) : '0';
  const dot = lang === 'fa' ? '٫' : '.';
  const fracStr = frac !== undefined ? dot + (lang === 'fa' ? toPersianDigits(frac) : frac) : '';
  return (neg ? '-' : '') + intFmt + fracStr;
}
