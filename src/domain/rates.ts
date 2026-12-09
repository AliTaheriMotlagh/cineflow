import { DEFAULT_RATES, type CurrencyCode, type Rates } from './currency';

/** tgju.org indicator slugs; each price is in Iranian Rial per 1 unit of the currency. */
export const TGJU_SLUGS: Partial<Record<CurrencyCode, string>> = {
  USD: 'price_dollar_rl',
  EUR: 'price_eur',
  GBP: 'price_gbp',
  AED: 'price_aed',
  TRY: 'price_try',
  CAD: 'price_cad',
  AUD: 'price_aud',
  INR: 'price_inr',
};

export const TGJU_API = 'https://api.tgju.org/v1/market/indicator/summary-table-data/';

export interface TgjuQuote {
  rial: number;
  date: string; // Gregorian YYYY/MM/DD
  jdate: string; // Jalali YYYY/MM/DD
}

/** First row of tgju's summary table = latest day: [open, low, high, close, change, %, date, jdate]. */
export function parseTgju(json: unknown): TgjuQuote {
  const row = (json as { data?: unknown[][] })?.data?.[0];
  if (!Array.isArray(row) || row.length < 8) throw new Error('Unexpected tgju response');
  const rial = Number(String(row[3]).replace(/,/g, ''));
  if (!Number.isFinite(rial) || rial <= 0) throw new Error('Invalid tgju price');
  return { rial, date: String(row[6]), jdate: String(row[7]) };
}

/** Converts Rial prices into "units per 1 USD" rates used everywhere in the app. */
export function ratesFromRial(prices: Partial<Record<CurrencyCode, number>>, base: Rates = DEFAULT_RATES): Rates {
  const usd = prices.USD;
  if (!usd) throw new Error('USD price is required');
  const r: Rates = { ...base, USD: 1, IRR: usd, IRT: usd / 10 };
  for (const [code, rial] of Object.entries(prices) as [CurrencyCode, number][]) {
    if (code !== 'USD' && rial > 0) r[code] = usd / rial;
  }
  return r;
}

export interface LiveRates {
  rates: Rates;
  jdate: string;
  date: string;
  fetchedAt: number;
  failed: CurrencyCode[];
}

/** Fetches all supported currencies from tgju.org in parallel. Missing ones keep their previous value. */
export async function fetchTgjuRates(base: Rates, fetchImpl: typeof fetch = fetch): Promise<LiveRates> {
  const entries = Object.entries(TGJU_SLUGS) as [CurrencyCode, string][];
  const results = await Promise.allSettled(
    entries.map(async ([code, slug]) => {
      const res = await fetchImpl(TGJU_API + slug);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return [code, parseTgju(await res.json())] as const;
    }),
  );
  const prices: Partial<Record<CurrencyCode, number>> = {};
  const failed: CurrencyCode[] = [];
  let latest: TgjuQuote | null = null;
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') {
      prices[r.value[0]] = r.value[1].rial;
      if (r.value[0] === 'USD') latest = r.value[1];
    } else failed.push(entries[i][0]);
  });
  if (!latest) throw new Error('Could not load the dollar rate from tgju.org');
  const q = latest as TgjuQuote;
  return { rates: ratesFromRial(prices, base), jdate: q.jdate, date: q.date, fetchedAt: Date.now(), failed };
}
