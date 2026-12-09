import { expect } from 'vitest';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { fetchTgjuRates, type LiveRates } from '@/domain/rates';
import { DEFAULT_RATES } from '@/domain/currency';

const feature = await loadFeature('tests/bdd/features/rates.feature');

describeFeature(feature, ({ Scenario }) => {
  Scenario('Converting Rial prices into budget rates', ({ Given, When, Then, And }) => {
    let fake: typeof fetch;
    let live: LiveRates;
    Given('tgju.org quotes the dollar at 2,895,000 Rial and the euro at 3,183,700 Rial', () => {
      const row = (p: string) => ({ data: [['', '', '', p, '', '', '2026/12/08', '1405/09/17']] });
      fake = (async (url: string) => new Response(JSON.stringify(row(url.endsWith('price_dollar_rl') ? '2,895,000' : url.endsWith('price_eur') ? '3,183,700' : '1,000,000')))) as unknown as typeof fetch;
    });
    When('the app refreshes exchange rates', async () => {
      live = await fetchTgjuRates(DEFAULT_RATES, fake);
    });
    Then('1 US dollar equals 289,500 Toman', () => expect(live.rates.IRT).toBe(289_500));
    And('1 euro equals about 318,370 Toman', () => expect(live.rates.IRT / live.rates.EUR).toBeCloseTo(318_370, 0));
    And('the update is stamped with the Jalali date "1405/09/17"', () => expect(live.jdate).toBe('1405/09/17'));
  });
});
