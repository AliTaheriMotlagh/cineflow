import { expect } from 'vitest';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { parseSRT, toSRT, type Subtitle } from '@/domain/edit';

const feature = await loadFeature('tests/bdd/features/subtitles.feature');

describeFeature(feature, ({ Scenario }) => {
  Scenario('Export and re-import subtitles', ({ Given, When, Then, And }) => {
    let subs: Subtitle[] = [];
    let srt = '';
    Given('subtitles "Hello" from 1 to 3.25 seconds and "سلام" from 4 to 6 seconds', () => {
      subs = [{ id: 'b', start: 4, end: 6, text: 'سلام' }, { id: 'a', start: 1, end: 3.25, text: 'Hello' }];
    });
    When('I export them as SRT', () => {
      srt = toSRT(subs);
    });
    Then('the file starts with "1\\n00:00:01,000 --> 00:00:03,250\\nHello"', () => {
      expect(srt.startsWith('1\n00:00:01,000 --> 00:00:03,250\nHello')).toBe(true);
    });
    And('importing the file gives back 2 subtitles with the same text', () => {
      const back = parseSRT(srt, () => 'x');
      expect(back.map((s) => s.text)).toEqual(['Hello', 'سلام']);
    });
  });
});
