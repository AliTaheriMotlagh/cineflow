import { describe, it, expect } from 'vitest';
import { checkKey, nextStep, overallProgress, phaseProgress, scoreQuiz, stepProgress } from './progress';

const phases = [
  { id: 'a', steps: [{ id: 's1', checklist: [1, 2] }, { id: 's2', checklist: [1, 2, 3, 4] }] },
  { id: 'b', steps: [{ id: 's3', checklist: [1, 2] }] },
];

describe('progress', () => {
  it('computes step, phase and overall progress', () => {
    const checks = { [checkKey('s1', 0)]: true, [checkKey('s1', 1)]: true, [checkKey('s2', 0)]: true };
    expect(stepProgress(phases[0].steps[0], checks)).toBe(1);
    expect(phaseProgress(phases[0], checks)).toBe(0.5);
    expect(overallProgress(phases, checks)).toBe(0.375);
  });
  it('finds the next incomplete step', () => {
    expect(nextStep(phases, {})!.step.id).toBe('s1');
    expect(nextStep(phases, { 's1:0': true, 's1:1': true })!.step.id).toBe('s2');
    const all = { 's1:0': true, 's1:1': true, 's2:0': true, 's2:1': true, 's2:2': true, 's2:3': true, 's3:0': true, 's3:1': true };
    expect(nextStep(phases, all)).toBeNull();
  });
  it('handles empty input', () => {
    expect(overallProgress([], {})).toBe(0);
    expect(stepProgress({ id: 'x', checklist: [] }, {})).toBe(0);
  });
  it('scores quizzes', () => {
    const qs = [{ q: '', options: [], answer: 1 }, { q: '', options: [], answer: 0 }, { q: '', options: [], answer: 2 }];
    expect(scoreQuiz(qs, [1, 0, 1])).toEqual({ correct: 2, total: 3, pct: 67, passed: false });
    expect(scoreQuiz(qs, [1, 0, 2]).passed).toBe(true);
  });
});
