export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'IRR' | 'IRT' | 'TRY' | 'AED' | 'INR' | 'CAD' | 'AUD';

export interface CurrencyInfo {
  code: CurrencyCode;
  symbol: string;
  name: string;
  nameFa: string;
  decimals: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyInfo> = {
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', nameFa: 'دلار آمریکا', decimals: 0 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', nameFa: 'یورو', decimals: 0 },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', nameFa: 'پوند', decimals: 0 },
  IRR: { code: 'IRR', symbol: '﷼', name: 'Iranian Rial', nameFa: 'ریال', decimals: 0 },
  IRT: { code: 'IRT', symbol: 'تومان', name: 'Iranian Toman', nameFa: 'تومان', decimals: 0 },
  TRY: { code: 'TRY', symbol: '₺', name: 'Turkish Lira', nameFa: 'لیر ترکیه', decimals: 0 },
  AED: { code: 'AED', symbol: 'AED', name: 'UAE Dirham', nameFa: 'درهم امارات', decimals: 0 },
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', nameFa: 'روپیه هند', decimals: 0 },
  CAD: { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', nameFa: 'دلار کانادا', decimals: 0 },
  AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', nameFa: 'دلار استرالیا', decimals: 0 },
};

/** Units of each currency per 1 USD. Editable in Settings — the Iranian free-market rate moves daily. */
export type Rates = Record<CurrencyCode, number>;

export const DEFAULT_RATES: Rates = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  IRR: 1_100_000,
  IRT: 110_000,
  TRY: 42,
  AED: 3.67,
  INR: 88,
  CAD: 1.38,
  AUD: 1.52,
};

/** Toman is always Rial / 10; keep them consistent whichever the user edited. */
export function normalizeRates(rates: Partial<Rates>, edited: 'IRR' | 'IRT' = 'IRR'): Rates {
  const r = { ...DEFAULT_RATES, ...rates };
  if (edited === 'IRR') r.IRT = r.IRR / 10;
  else r.IRR = r.IRT * 10;
  return r;
}

export function convert(amount: number, from: CurrencyCode, to: CurrencyCode, rates: Rates = DEFAULT_RATES): number {
  if (from === to) return amount;
  const fromRate = rates[from];
  const toRate = rates[to];
  if (!fromRate || !toRate) throw new Error(`Missing exchange rate for ${!fromRate ? from : to}`);
  return (amount / fromRate) * toRate;
}

/** Rounds to a "human" figure appropriate to the magnitude (e.g. 12,345,678 → 12,350,000). */
export function roundNice(n: number): number {
  if (n === 0) return 0;
  const abs = Math.abs(n);
  const step = abs >= 1e8 ? 1e5 : abs >= 1e6 ? 1e4 : abs >= 1e4 ? 100 : abs >= 100 ? 5 : 1;
  return Math.round(n / step) * step;
}

export function formatMoney(amount: number, code: CurrencyCode, lang: 'en' | 'fa' = 'en'): string {
  const info = CURRENCIES[code];
  const locale = lang === 'fa' ? 'fa-IR' : 'en-US';
  const num = new Intl.NumberFormat(locale, { maximumFractionDigits: info.decimals }).format(Math.round(amount));
  if (code === 'IRT' || code === 'IRR') return lang === 'fa' ? `${num} ${info.nameFa}` : `${num} ${code === 'IRT' ? 'Toman' : 'IRR'}`;
  return info.symbol.length <= 3 && !/^[A-Z]+$/.test(info.symbol) ? `${info.symbol}${num}` : `${num} ${info.symbol}`;
}

/** Compact display for charts and tiles: 1.2M, 340K, 1.1B. */
export function formatCompact(amount: number, lang: 'en' | 'fa' = 'en'): string {
  return new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(amount);
}

/** Tile-friendly money: full figure below 10M, compact above (e.g. "517M Toman"). */
export function formatMoneyShort(amount: number, code: CurrencyCode, lang: 'en' | 'fa' = 'en'): string {
  if (Math.abs(amount) < 1e7) return formatMoney(amount, code, lang);
  const n = formatCompact(amount, lang);
  const info = CURRENCIES[code];
  if (code === 'IRT' || code === 'IRR') return lang === 'fa' ? `${n} ${info.nameFa}` : `${n} ${code === 'IRT' ? 'Toman' : 'IRR'}`;
  return /^[A-Z]+$/.test(info.symbol) ? `${n} ${info.symbol}` : `${info.symbol}${n}`;
}
