import { describe, it, expect } from 'vitest';
import { fetchTgjuRates, parseTgju, ratesFromRial, TGJU_API } from './rates';
import { DEFAULT_RATES } from './currency';

const row = (close: string) => ({ data: [['1', '1', '1', close, '<span>1</span>', '<span>1%</span>', '2026/12/08', '1405/09/17']] });

describe('tgju.org rates', () => {
  it('parses the latest close price in Rial', () => {
    expect(parseTgju(row('2,895,000'))).toEqual({ rial: 2_895_000, date: '2026/12/08', jdate: '1405/09/17' });
    expect(() => parseTgju({ data: [] })).toThrow();
    expect(() => parseTgju(row('n/a'))).toThrow();
  });
  it('converts Rial prices to units-per-USD', () => {
    const r = ratesFromRial({ USD: 2_895_000, EUR: 3_183_700 });
    expect(r.IRR).toBe(2_895_000);
    expect(r.IRT).toBe(289_500);
    expect(r.EUR).toBeCloseTo(0.909, 3);
    expect(r.GBP).toBe(DEFAULT_RATES.GBP);
    expect(() => ratesFromRial({ EUR: 1 })).toThrow(/USD/);
  });
  it('fetches all currencies and tolerates partial failures', async () => {
    const urls: string[] = [];
    const fake = (async (url: string) => {
      urls.push(url);
      if (url.endsWith('price_gbp')) return new Response('', { status: 500 });
      return new Response(JSON.stringify(row(url.endsWith('price_dollar_rl') ? '2,895,000' : '1,000,000')));
    }) as unknown as typeof fetch;
    const live = await fetchTgjuRates(DEFAULT_RATES, fake);
    expect(urls).toContain(`${TGJU_API}price_dollar_rl`);
    expect(live.rates.IRT).toBe(289_500);
    expect(live.rates.EUR).toBeCloseTo(2.895);
    expect(live.failed).toEqual(['GBP']);
    expect(live.jdate).toBe('1405/09/17');
  });
  it('fails clearly when the dollar rate is unavailable', async () => {
    const fake = (async () => new Response('', { status: 503 })) as unknown as typeof fetch;
    await expect(fetchTgjuRates(DEFAULT_RATES, fake)).rejects.toThrow(/dollar/);
  });
});
