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

import { PIPELINE_FA } from './fa/pipeline';
import { ROLES_FA } from './fa/roles';
import { TOOLS_FA } from './fa/tools';
import { GLOSSARY_FA, QUIZZES_FA, REGION_PERMITS_FA, RESOURCES_FA } from './fa/resources';
import { BUDGET_FA, estimateBudget } from '@/domain/budget';
import { REGION_LIST } from '@/domain/regions';

const persian = /[؀-ۿ]/;

describe('Persian content is complete', () => {
  it.each(ALL_STEPS.map((s) => [s.id, s] as const))('step %s is fully translated', (id, s) => {
    const fa = PIPELINE_FA[id];
    expect(fa, id).toBeDefined();
    expect(fa.how).toHaveLength(s.how.length);
    expect(fa.tips).toHaveLength(s.tips.length);
    expect(fa.deliverables).toHaveLength(s.deliverables.length);
    expect(Boolean(fa.iran)).toBe(Boolean(s.iran));
    [fa.why, fa.duration, ...fa.how, ...fa.tips, ...fa.deliverables, fa.iran ?? 'ف'].forEach((x) => expect(x).toMatch(persian));
  });
  it('every role is translated with matching lists', () => {
    ROLES.forEach((r) => {
      const fa = ROLES_FA[r.id];
      expect(fa, r.id).toBeDefined();
      expect(fa.responsibilities).toHaveLength(r.responsibilities.length);
      expect(fa.skills).toHaveLength(r.skills.length);
      [fa.summary, fa.career, fa.exercise].forEach((x) => expect(x).toMatch(persian));
    });
  });
  it('every tool, resource, region and glossary term has Persian text', () => {
    TOOLS.forEach((t) => expect(TOOLS_FA[t.id], t.id).toMatch(persian));
    RESOURCES.forEach((r) => expect(RESOURCES_FA[r.title]?.desc, r.title).toMatch(persian));
    REGION_LIST.forEach((r) => expect(REGION_PERMITS_FA[r.id], r.id).toMatch(persian));
    expect(GLOSSARY_FA).toHaveLength(GLOSSARY.length);
  });
  it('quizzes mirror the English ones', () => {
    PIPELINE.forEach((p) => {
      expect(QUIZZES_FA[p.id]).toHaveLength(PHASE_QUIZZES[p.id].length);
      QUIZZES_FA[p.id].forEach((q, i) => expect(q.answer).toBe(PHASE_QUIZZES[p.id][i].answer));
    });
  });
  it('generated budgets are fully Persian in Persian mode', () => {
    const b = estimateBudget({ format: 'feature', shootDays: 20, crewSize: 'large', regionId: 'iran', currency: 'IRT', lang: 'fa' });
    b.lines.forEach((l) => {
      expect(l.category).toMatch(persian);
      expect(l.description).toMatch(persian);
    });
    expect(Object.keys(BUDGET_FA).length).toBeGreaterThan(50);
  });
});
