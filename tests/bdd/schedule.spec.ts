import { expect } from 'vitest';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { autoSchedule, fromISO, type ShootDay } from '@/domain/schedule';
import { REGIONS, type Region } from '@/domain/regions';
import type { Scene } from '@/domain/screenplay';

const feature = await loadFeature('tests/bdd/features/schedule.feature');

describeFeature(feature, ({ Scenario }) => {
  Scenario('Auto-schedule in Iran skips Fridays', ({ Given, When, Then, And }) => {
    let region: Region;
    let scenes: Scene[];
    let days: ShootDay[];
    Given('a project in "iran" whose script has 3 long scenes at different locations', () => {
      region = REGIONS.iran;
      scenes = ['A', 'B', 'C'].map((loc, i) => ({ number: i + 1, heading: loc, intExt: 'INT', location: loc, time: 'DAY', characters: [], lines: 0, eighths: 36, synopsis: '' }));
    });
    When('I auto-schedule from Thursday "2026-12-10" with 5 pages per day', () => {
      days = autoSchedule(scenes, { startDate: '2026-12-10', eighthsPerDay: 40, daysOff: region.daysOff });
    });
    Then('there are 3 shoot days', () => expect(days).toHaveLength(3));
    And('no shoot day falls on a Friday', () => {
      days.forEach((d) => expect(fromISO(d.date).getDay()).not.toBe(5));
    });
  });
});
