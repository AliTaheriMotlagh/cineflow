/** Single entry point for bilingual content: English source + Persian overlays. */
import type { Lang } from '@/store/types';
import type { Resource, Role, Step, Tool } from './types';
import { PIPELINE_FA } from './fa/pipeline';
import { ROLES_FA } from './fa/roles';
import { PRICING_FA, TIER_FA, TOOLS_FA } from './fa/tools';
import { GLOSSARY_FA, QUIZZES_FA, REGION_PERMITS_FA, RESOURCES_FA } from './fa/resources';
import { GLOSSARY, PHASE_QUIZZES } from './resources';
import { REGIONS, type RegionId } from '@/domain/regions';

export function stepText(step: Step, lang: Lang) {
  const fa = lang === 'fa' ? PIPELINE_FA[step.id] : undefined;
  return fa
    ? { why: fa.why, how: fa.how, tips: fa.tips, deliverables: fa.deliverables, duration: fa.duration, iran: fa.iran }
    : { why: step.why, how: step.how, tips: step.tips, deliverables: step.deliverables, duration: step.duration, iran: step.iran };
}

export function roleText(role: Role, lang: Lang) {
  const fa = lang === 'fa' ? ROLES_FA[role.id] : undefined;
  return fa ?? { summary: role.summary, responsibilities: role.responsibilities, skills: role.skills, career: role.career, exercise: role.exercise };
}

export const toolDesc = (t: Tool, lang: Lang) => (lang === 'fa' ? TOOLS_FA[t.id] ?? t.desc : t.desc);
export const toolPlatforms = (t: Tool, lang: Lang) => (lang === 'fa' ? TIER_FA[t.platforms] ?? t.platforms : t.platforms);
export const pricingLabel = (p: string, lang: Lang) => (lang === 'fa' ? PRICING_FA[p] ?? p : p);

export function resourceText(r: Resource, lang: Lang) {
  const fa = lang === 'fa' ? RESOURCES_FA[r.title] : undefined;
  return { title: fa?.title ?? r.title, desc: fa?.desc ?? r.desc, original: r.title };
}

export const glossary = (lang: Lang) => (lang === 'fa' ? GLOSSARY_FA : GLOSSARY);
export const quizFor = (phaseId: string, lang: Lang) => (lang === 'fa' ? QUIZZES_FA[phaseId] : PHASE_QUIZZES[phaseId]);
export const permitsText = (id: RegionId, lang: Lang) => (lang === 'fa' ? REGION_PERMITS_FA[id] : REGIONS[id].permits);
