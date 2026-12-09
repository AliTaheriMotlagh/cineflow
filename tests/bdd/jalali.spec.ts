import { expect } from 'vitest';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { isoToJalali, jalaliToIso } from '@/domain/jalali';

const feature = await loadFeature('tests/bdd/features/jalali.feature');

describeFeature(feature, ({ ScenarioOutline }) => {
  ScenarioOutline('Gregorian and Jalali dates match', ({ Given, Then, And }, variables) => {
    let iso = '';
    Given('the Gregorian date "<iso>"', () => {
      iso = variables.iso;
    });
    Then('the Jalali date is <jy>/<jm>/<jd>', () => {
      expect(isoToJalali(iso)).toEqual({ jy: Number(variables.jy), jm: Number(variables.jm), jd: Number(variables.jd) });
    });
    And('converting back gives "<iso>"', () => {
      expect(jalaliToIso(Number(variables.jy), Number(variables.jm), Number(variables.jd))).toBe(iso);
    });
  });
});
