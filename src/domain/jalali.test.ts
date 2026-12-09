import { describe, it, expect } from 'vitest';
import { isJalaliLeap, isoToJalali, jalaliMonthLength, jalaliToIso, jalaliWeekday, toGregorian, toJalali } from './jalali';

describe('Jalali calendar', () => {
  it.each([
    ['2026-12-08', 1405, 9, 17], // matches tgju.org's own date pair
    ['2024-03-20', 1403, 1, 1], // Nowruz 1403
    ['2025-03-21', 1404, 1, 1], // Nowruz 1404
    ['2026-03-21', 1405, 1, 1], // Nowruz 1405
    ['1979-02-11', 1357, 11, 22],
    ['2000-01-01', 1378, 10, 11],
  ])('%s = %i/%i/%i', (iso, jy, jm, jd) => {
    expect(isoToJalali(iso)).toEqual({ jy, jm, jd });
    expect(jalaliToIso(jy, jm, jd)).toBe(iso);
  });
  it('round-trips every day of a multi-year span', () => {
    const d = new Date(2023, 0, 1);
    for (let i = 0; i < 1500; i++, d.setDate(d.getDate() + 1)) {
      const j = toJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
      const g = toGregorian(j.jy, j.jm, j.jd);
      expect([g.gy, g.gm, g.gd]).toEqual([d.getFullYear(), d.getMonth() + 1, d.getDate()]);
    }
  });
  it('knows leap years and month lengths', () => {
    expect(isJalaliLeap(1403)).toBe(true);
    expect(isJalaliLeap(1404)).toBe(false);
    expect(jalaliMonthLength(1403, 12)).toBe(30);
    expect(jalaliMonthLength(1404, 12)).toBe(29);
    expect(jalaliMonthLength(1404, 1)).toBe(31);
    expect(jalaliMonthLength(1404, 7)).toBe(30);
  });
  it('gives Saturday-based weekdays (Friday = 6)', () => {
    expect(jalaliWeekday(1405, 9, 20)).toBe(6); // 2026-12-11 is a Friday
    expect(jalaliWeekday(1405, 9, 14)).toBe(0); // 2026-12-05 is a Saturday
  });
});
