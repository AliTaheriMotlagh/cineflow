import { describe, it, expect } from 'vitest';
import { PIPELINE, ALL_STEPS, findStep } from './pipeline';
import { ROLES, ROLE_BY_ID } from './roles';
import { TOOLS, TOOL_BY_ID } from './tools';
import { GLOSSARY, PHASE_QUIZZES, RESOURCES } from './resources';
import { DICT } from '@/i18n';

describe('content integrity', () => {
  it('has 5 phases in production order', () => {
    expect(PIPELINE.map((p) => p.id)).toEqual(['development', 'preproduction', 'production', 'postproduction', 'distribution']);
  });
  it('step, role and tool ids are unique', () => {
    expect(new Set(ALL_STEPS.map((s) => s.id)).size).toBe(ALL_STEPS.length);
    expect(new Set(ROLES.map((r) => r.id)).size).toBe(ROLES.length);
    expect(new Set(TOOLS.map((t) => t.id)).size).toBe(TOOLS.length);
  });
  it.each(ALL_STEPS.map((s) => [s.id, s] as const))('step %s is complete and bilingual', (_id, s) => {
    expect(s.title.en && s.title.fa && s.summary.en && s.summary.fa).toBeTruthy();
    expect(s.how.length).toBeGreaterThanOrEqual(3);
    expect(s.checklist.length).toBeGreaterThanOrEqual(3);
    s.checklist.forEach((c) => expect(c.en && c.fa).toBeTruthy());
    s.roles.forEach((r) => expect(ROLE_BY_ID.has(r), `unknown role ${r}`).toBe(true));
    s.tools.forEach((t) => expect(TOOL_BY_ID.has(t), `unknown tool ${t}`).toBe(true));
  });
  it('roles reference known tools', () => {
    ROLES.forEach((r) => r.tools.forEach((t) => expect(TOOL_BY_ID.has(t), `${r.id}: unknown tool ${t}`).toBe(true)));
  });
  it('every role is used somewhere in the pipeline', () => {
    const used = new Set(ALL_STEPS.flatMap((s) => s.roles));
    ROLES.forEach((r) => expect(used.has(r.id), `role ${r.id} unused`).toBe(true));
  });
  it('has quizzes for every phase with valid answers', () => {
    PIPELINE.forEach((p) => {
      const qs = PHASE_QUIZZES[p.id];
      expect(qs.length).toBeGreaterThan(0);
      qs.forEach((q) => expect(q.answer).toBeLessThan(q.options.length));
    });
  });
  it('offers Iran-specific resources and Iran-friendly tools', () => {
    expect(RESOURCES.filter((r) => r.region === 'iran').length).toBeGreaterThan(8);
    expect(TOOLS.filter((t) => t.iranFriendly).length).toBeGreaterThan(20);
    expect(GLOSSARY.length).toBeGreaterThan(40);
  });
  it('findStep returns the parent phase', () => {
    expect(findStep('casting')!.phase.id).toBe('preproduction');
    expect(findStep('nope')).toBeNull();
  });
  it('Persian dictionary covers every English key', () => {
    Object.keys(DICT.en).forEach((k) => expect(DICT.fa[k as keyof typeof DICT.fa], k).toBeTruthy());
  });
});
