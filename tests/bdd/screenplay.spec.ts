import { expect } from 'vitest';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { parseScreenplay, type Breakdown } from '@/domain/screenplay';

const feature = await loadFeature('tests/bdd/features/screenplay.feature');

describeFeature(feature, ({ Scenario }) => {
  Scenario('Break down a script with English and Persian scenes', ({ Given, When, Then, And }) => {
    let text = '';
    let bd: Breakdown;
    Given('a screenplay with these lines', (_ctx, docString: string) => {
      text = docString;
    });
    When('I run the breakdown', () => {
      bd = parseScreenplay(text);
    });
    Then('there are 2 scenes', () => expect(bd.scenes).toHaveLength(2));
    And('scene 2 is an "INT" scene at night', () => {
      expect(bd.scenes[1]).toMatchObject({ intExt: 'INT', time: 'NIGHT' });
    });
    And('the characters are "SARA" and "مادر"', () => {
      expect(bd.characters.map((c) => c.name).sort()).toEqual(['SARA', 'مادر'].sort());
    });
  });
});
