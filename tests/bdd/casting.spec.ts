import { expect } from 'vitest';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { nextStage, rankTalent, type Audition, type CastingRole, type Talent } from '@/domain/casting';

const feature = await loadFeature('tests/bdd/features/casting.feature');

describeFeature(feature, ({ Scenario }) => {
  Scenario('Rank performers and cast the best match', ({ Given, When, Then, And }) => {
    let role: CastingRole;
    let talents: Talent[];
    let ranked: ReturnType<typeof rankTalent>;
    let audition: Audition;
    const person = (name: string, ageMin: number, ageMax: number): Talent => ({ id: name, name, gender: 'female', ageMin, ageMax, skills: [], languages: [], city: '', contact: '' });
    Given('a role "SARA" for a "female" aged 28 to 36', () => {
      role = { id: 'sara', name: 'SARA', description: '', gender: 'female', ageMin: 28, ageMax: 36, skills: [], languages: [] };
    });
    And('performers "Neda" aged 27 to 33 and "Reza" aged 50 to 60', () => {
      talents = [person('Reza', 50, 60), person('Neda', 27, 33)];
      talents[0].gender = 'male';
    });
    When('I rank the performers for "SARA"', () => {
      ranked = rankTalent(role, talents);
    });
    Then('"Neda" ranks first', () => expect(ranked[0].talent.name).toBe('Neda'));
    When('I add "Neda" to auditions and advance her 4 times', () => {
      audition = { id: 'a', roleId: role.id, talentId: 'Neda', stage: 'applied' };
      for (let i = 0; i < 4; i++) audition = { ...audition, stage: nextStage(audition.stage) };
    });
    Then('"Neda" is cast', () => expect(audition.stage).toBe('cast'));
  });
});
