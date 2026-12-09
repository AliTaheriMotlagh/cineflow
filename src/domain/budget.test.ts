import { describe, it, expect } from 'vitest';
import { budgetToCSV, convertBudget, estimateBudget, lineTotal, summarize, type Budget } from './budget';

const budget: Budget = {
  currency: 'USD',
  contingencyPct: 10,
  insurancePct: 5,
  lines: [
    { id: '1', section: 'atl', category: 'Director', description: 'Director', qty: 10, unit: 'day', rate: 500, actual: 4000 },
    { id: '2', section: 'production', category: 'Camera', description: 'Camera, "A" package', qty: 5, unit: 'day', rate: 200, actual: 1200 },
    { id: '3', section: 'post', category: 'Editorial', description: 'Editor', qty: 4, unit: 'day', rate: 250 },
  ],
};

describe('budget summary', () => {
  it('computes line totals and ignores negatives', () => {
    expect(lineTotal({ qty: 3, rate: 100 })).toBe(300);
    expect(lineTotal({ qty: -1, rate: 100 })).toBe(0);
  });
  it('sums subtotal, contingency, insurance and grand total', () => {
    const s = summarize(budget);
    expect(s.subtotal).toBe(7000);
    expect(s.contingency).toBe(700);
    expect(s.insurance).toBe(350);
    expect(s.grandTotal).toBe(8050);
  });
  it('tracks actual spend and variance', () => {
    const s = summarize(budget);
    expect(s.actualTotal).toBe(5200);
    expect(s.variance).toBe(1800);
  });
  it('groups by section and category (largest first)', () => {
    const s = summarize(budget);
    expect(s.bySection).toEqual({ atl: 5000, production: 1000, post: 1000, other: 0 });
    expect(s.byCategory[0].category).toBe('Director');
  });
  it('handles an empty budget', () => expect(summarize({ ...budget, lines: [] }).grandTotal).toBe(0));
});

describe('estimateBudget', () => {
  it('scales by region cost index — Iran is far cheaper than the US in USD terms', () => {
    const us = summarize(estimateBudget({ format: 'short', shootDays: 3, crewSize: 'small', regionId: 'usa', currency: 'USD' }));
    const ir = summarize(estimateBudget({ format: 'short', shootDays: 3, crewSize: 'small', regionId: 'iran', currency: 'USD' }));
    expect(ir.subtotal).toBeLessThan(us.subtotal * 0.15);
    expect(us.subtotal).toBeGreaterThan(10_000);
  });
  it('outputs in the requested currency (Toman for Iran)', () => {
    const b = estimateBudget({ format: 'feature', shootDays: 20, crewSize: 'medium', regionId: 'iran', currency: 'IRT' });
    expect(b.currency).toBe('IRT');
    expect(summarize(b).subtotal).toBeGreaterThan(1_000_000_000);
    expect(b.insurancePct).toBe(0);
  });
  it('adds more departments for larger crews', () => {
    const micro = estimateBudget({ format: 'short', shootDays: 2, crewSize: 'micro', regionId: 'usa', currency: 'USD' });
    const large = estimateBudget({ format: 'short', shootDays: 2, crewSize: 'large', regionId: 'usa', currency: 'USD' });
    expect(large.lines.length).toBeGreaterThan(micro.lines.length);
    expect(micro.lines.some((l) => l.description === 'Script supervisor')).toBe(false);
    expect(large.lines.some((l) => l.description === 'Script supervisor')).toBe(true);
  });
  it('more shoot days cost more', () => {
    const a = summarize(estimateBudget({ format: 'feature', shootDays: 10, crewSize: 'small', regionId: 'uk', currency: 'GBP' })).subtotal;
    const b = summarize(estimateBudget({ format: 'feature', shootDays: 25, crewSize: 'small', regionId: 'uk', currency: 'GBP' })).subtotal;
    expect(b).toBeGreaterThan(a);
  });
  it('every line has positive qty and rate and unique ids', () => {
    const b = estimateBudget({ format: 'documentary', shootDays: 12, crewSize: 'medium', regionId: 'turkey', currency: 'TRY' });
    expect(b.lines.every((l) => l.qty > 0 && l.rate > 0)).toBe(true);
    expect(new Set(b.lines.map((l) => l.id)).size).toBe(b.lines.length);
  });
});

describe('convertBudget & CSV', () => {
  it('converts rates and actuals', () => {
    const c = convertBudget(budget, 'IRT');
    expect(c.currency).toBe('IRT');
    expect(c.lines[0].rate).toBe(55_000_000);
    expect(c.lines[2].actual).toBeUndefined();
  });
  it('exports CSV with escaping and totals', () => {
    const csv = budgetToCSV(budget);
    expect(csv.split('\n')[0]).toContain('Rate (USD)');
    expect(csv).toContain('"Camera, ""A"" package"');
    expect(csv).toContain('GRAND TOTAL,,,,8050');
  });
});
