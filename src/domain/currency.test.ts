import { describe, it, expect } from 'vitest';
import { convert, DEFAULT_RATES, formatMoney, formatMoneyShort, normalizeRates, roundNice, formatCompact } from './currency';

describe('currency', () => {
  it('converts via USD base rates', () => {
    expect(convert(100, 'USD', 'EUR')).toBeCloseTo(92);
    expect(convert(110_000, 'IRT', 'USD')).toBeCloseTo(1);
    expect(convert(1, 'USD', 'IRR')).toBe(1_100_000);
  });
  it('is identity for same currency', () => expect(convert(42, 'GBP', 'GBP')).toBe(42));
  it('round-trips without drift', () => expect(convert(convert(500, 'USD', 'TRY'), 'TRY', 'USD')).toBeCloseTo(500));
  it('throws on missing rate', () => expect(() => convert(1, 'USD', 'EUR', { ...DEFAULT_RATES, EUR: 0 })).toThrow(/EUR/));
  it('keeps Toman = Rial / 10 whichever is edited', () => {
    expect(normalizeRates({ IRR: 900_000 }, 'IRR').IRT).toBe(90_000);
    expect(normalizeRates({ IRT: 120_000 }, 'IRT').IRR).toBe(1_200_000);
  });
  it('rounds to human figures by magnitude', () => {
    expect(roundNice(12_345_678)).toBe(12_350_000);
    expect(roundNice(1234)).toBe(1235);
    expect(roundNice(7)).toBe(7);
    expect(roundNice(0)).toBe(0);
  });
  it('formats money per currency and language', () => {
    expect(formatMoney(1500, 'USD')).toBe('$1,500');
    expect(formatMoney(2_500_000, 'IRT')).toBe('2,500,000 Toman');
    expect(formatMoney(2_500_000, 'IRT', 'fa')).toContain('تومان');
    expect(formatMoney(300, 'AED')).toBe('300 AED');
  });
  it('formats compact numbers', () => expect(formatCompact(1_200_000)).toBe('1.2M'));
  it('shortens only large amounts for tiles', () => {
    expect(formatMoneyShort(9_500, 'USD')).toBe('$9,500');
    expect(formatMoneyShort(516_989_550, 'IRT')).toBe('517M Toman');
    expect(formatMoneyShort(25_000_000, 'EUR')).toBe('€25M');
  });
});
