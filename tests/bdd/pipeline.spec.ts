import { expect } from 'vitest';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { useProjects } from '@/store/projects';
import { PIPELINE, findStep } from '@/data/pipeline';
import { nextStep, overallProgress } from '@/domain/progress';

const feature = await loadFeature('tests/bdd/features/pipeline.feature');
const project = () => {
  const s = useProjects.getState();
  return s.projects.find((p) => p.id === s.activeId)!;
};

describeFeature(feature, ({ Scenario }) => {
  Scenario('Completing a step moves me to the next one', ({ Given, When, Then, And }) => {
    Given('a new project', () => {
      useProjects.setState({ projects: [], activeId: null });
      useProjects.getState().create({ title: 'BDD', format: 'short', regionId: 'global', shootDays: 2, crewSize: 'micro' });
    });
    Then('my next step is "Idea & concept"', () => {
      expect(nextStep(PIPELINE, project().checks)!.step.title.en).toBe('Idea & concept');
    });
    When('I complete every checklist item of "idea"', () => {
      findStep('idea')!.step.checklist.forEach((_, i) => useProjects.getState().toggleCheck('idea', i));
    });
    Then('my next step is "Research & story world"', () => {
      expect(nextStep(PIPELINE, project().checks)!.step.title.en).toBe('Research & story world');
    });
    And('my overall progress is greater than 0', () => {
      expect(overallProgress(PIPELINE, project().checks)).toBeGreaterThan(0);
    });
  });
});
