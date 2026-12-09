import { describe, it, expect } from 'vitest';
import { formatTyping, groupDigits, normalizeDigits, parseNumber, toPersianDigits } from './numbers';

describe('number input helpers', () => {
  it('normalizes Persian, Arabic digits and separators', () => {
    expect(normalizeDigits('۱٬۲۵۰٬۰۰۰')).toBe('1250000');
    expect(normalizeDigits('٣٤٥')).toBe('345');
    expect(normalizeDigits('12,500.75')).toBe('12500.75');
    expect(normalizeDigits('۱۲٫۵')).toBe('12.5');
  });
  it('parses or returns NaN', () => {
    expect(parseNumber('۲,۵۰۰,۰۰۰')).toBe(2_500_000);
    expect(parseNumber('-12.5')).toBe(-12.5);
    expect(parseNumber('')).toBeNaN();
    expect(parseNumber('12a')).toBeNaN();
    expect(parseNumber('-')).toBeNaN();
  });
  it('groups digits per language', () => {
    expect(groupDigits(1250000)).toBe('1,250,000');
    expect(groupDigits(1250000, 'fa')).toBe('۱٬۲۵۰٬۰۰۰');
    expect(toPersianDigits('2026')).toBe('۲۰۲۶');
  });
  it('formats while typing, keeping a trailing decimal point', () => {
    expect(formatTyping('1250000')).toBe('1,250,000');
    expect(formatTyping('12.')).toBe('12.');
    expect(formatTyping('۱۲۵۰۰')).toBe('12,500');
    expect(formatTyping('12500', 'fa')).toBe('۱۲٬۵۰۰');
    expect(formatTyping('')).toBe('');
  });
});
