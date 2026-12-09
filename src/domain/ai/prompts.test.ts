import { describe, it, expect } from 'vitest';
import { actionsFor, buildSystem, projectContext, QUICK_ACTIONS, SYSTEM_PROMPT } from './prompts';
import { createProject } from '@/store/projects';
import { SAMPLE_SCRIPT } from '../screenplay';

describe('AI prompts', () => {
  const p = { ...createProject({ title: 'The Last Reel', format: 'short', regionId: 'iran', shootDays: 3, crewSize: 'small' }), script: SAMPLE_SCRIPT };
  it('builds a compact project digest', () => {
    const ctx = projectContext(p, 'fa');
    expect(ctx).toContain('"The Last Reel"');
    expect(ctx).toContain('Iran');
    expect(ctx).toContain('IRT');
    expect(ctx).toContain('5 scenes');
    expect(ctx).toContain('Persian');
    expect(ctx.length).toBeLessThan(800);
  });
  it('handles no project', () => expect(projectContext(undefined, 'en')).toMatch(/No project/));
  it('keeps the system prompt stable (cacheable prefix first)', () => {
    expect(buildSystem(p, 'en', 'budget').startsWith(SYSTEM_PROMPT)).toBe(true);
  });
  it('has unique quick actions with bounded output', () => {
    expect(new Set(QUICK_ACTIONS.map((a) => a.id)).size).toBe(QUICK_ACTIONS.length);
    QUICK_ACTIONS.forEach((a) => {
      expect(a.maxTokens).toBeLessThanOrEqual(2000);
      expect(a.fa.length).toBeGreaterThan(0);
      expect(a.prompt(p, 'x').length).toBeGreaterThan(10);
    });
  });
  it('filters actions per section and always includes general ones', () => {
    const ids = actionsFor('budget').map((a) => a.id);
    expect(ids).toContain('budget-review');
    expect(ids).toContain('next');
    expect(ids).not.toContain('casting-call');
  });
});
