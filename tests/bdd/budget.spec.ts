import { expect } from 'vitest';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { estimateBudget, summarize, type Budget, type CrewSize, type FilmFormat } from '@/domain/budget';
import type { RegionId } from '@/domain/regions';

const feature = await loadFeature('tests/bdd/features/budget.feature');

describeFeature(feature, ({ Scenario }) => {
  Scenario('Estimate a short film budget in Iran', ({ Given, When, Then, And }) => {
    let input: Parameters<typeof estimateBudget>[0];
    let budget: Budget;
    Given('I plan a "short" film in "iran" with 4 shoot days and a "small" crew', () => {
      input = { format: 'short' as FilmFormat, regionId: 'iran' as RegionId, shootDays: 4, crewSize: 'small' as CrewSize, currency: 'IRT' };
    });
    When('I generate the budget estimate', () => {
      budget = estimateBudget(input);
    });
    Then('the budget currency is "IRT"', () => expect(budget.currency).toBe('IRT'));
    And('the budget includes a "Director of Photography" line', () => {
      expect(budget.lines.some((l) => l.description === 'Director of Photography')).toBe(true);
    });
    And('the grand total includes 10 percent contingency', () => {
      const s = summarize(budget);
      expect(s.contingency).toBeCloseTo(s.subtotal * 0.1);
    });
  });

  Scenario('Track spending against the plan', ({ Given, When, Then }) => {
    let budget: Budget;
    Given('a budget with a "Camera package" line of 5 days at 200 USD', () => {
      budget = { currency: 'USD', contingencyPct: 0, insurancePct: 0, lines: [{ id: 'c', section: 'production', category: 'Camera', description: 'Camera package', qty: 5, unit: 'day', rate: 200 }] };
    });
    When('I record actual spending of 1300 on that line', () => {
      budget.lines[0].actual = 1300;
    });
    Then('the budget shows I am over budget by 300', () => expect(summarize(budget).variance).toBe(-300));
  });
});
