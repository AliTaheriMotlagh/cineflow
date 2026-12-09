import type { Project, Lang } from '@/store/types';
import { summarize } from '../budget';
import { REGIONS } from '../regions';
import { parseScreenplay } from '../screenplay';
import type { Effort } from './client';

/** Short, stable system prompt (stable bytes = cacheable prefix). Project context is sent per request. */
export const SYSTEM_PROMPT = `You are CineFlow Assistant, a senior film producer, director and film-school teacher.
Help independent filmmakers in Iran and worldwide plan, shoot and finish films.
Rules:
- Be practical and concise. Prefer numbered steps, short bullet lists and tables.
- Fit advice to the project's country, budget, format and currency when given.
- For Iran, account for Ershad permits, local crew customs, sanctions (prefer free or locally available tools) and the Toman.
- Mark any cost figure as an estimate.
- Reply in the user's language (Persian replies in fluent Persian).`;

export type AISection = 'general' | 'pipeline' | 'budget' | 'schedule' | 'script' | 'casting' | 'academy' | 'tools';

/** Compact project digest — a few hundred tokens instead of the whole project JSON. */
export function projectContext(p: Project | undefined, lang: Lang): string {
  if (!p) return `No project yet. UI language: ${lang}.`;
  const s = summarize(p.budget);
  const bd = p.script ? parseScreenplay(p.script) : null;
  const region = REGIONS[p.regionId];
  const lines = [
    `Project: "${p.title}" — ${p.format.replace('_', ' ')}, ${p.genre || 'genre n/a'}, ${region.name}.`,
    p.logline && `Logline: ${p.logline}`,
    `Start ${p.startDate}; planned shoot days ${p.shootDays}.`,
    `Budget: ${Math.round(s.grandTotal).toLocaleString('en-US')} ${p.budget.currency} total (${p.budget.lines.length} lines), spent ${Math.round(s.actualTotal).toLocaleString('en-US')}.`,
    bd && bd.scenes.length && `Script: ${bd.scenes.length} scenes, ${bd.pages} pages, ${bd.characters.length} characters (${bd.characters.slice(0, 6).map((c) => c.name).join(', ')}), ${bd.locations.length} locations.`,
    p.schedule.length && `Schedule: ${p.schedule.length} shoot days from ${p.schedule[0].date}.`,
    p.roles.length && `Casting: ${p.roles.length} roles, ${p.talents.length} performers in pool.`,
    `UI language: ${lang === 'fa' ? 'Persian' : 'English'}.`,
  ];
  return lines.filter(Boolean).join('\n');
}

export interface QuickAction {
  id: string;
  section: AISection;
  en: string;
  fa: string;
  effort: Effort;
  maxTokens: number;
  prompt: (p: Project | undefined, extra?: string) => string;
}

const sceneDigest = (p?: Project) => {
  if (!p?.script) return '(no script yet)';
  return parseScreenplay(p.script)
    .scenes.slice(0, 40)
    .map((s) => `${s.number}. ${s.heading} [${s.characters.join(', ')}] ${s.eighths}/8`)
    .join('\n');
};

export const QUICK_ACTIONS: QuickAction[] = [
  { id: 'next', section: 'general', en: 'What should I do next?', fa: 'قدم بعدی من چیست؟', effort: 'low', maxTokens: 1200, prompt: () => 'Based on my project, list the 5 most important next actions this week, with who does each.' },
  { id: 'logline', section: 'pipeline', en: 'Write 5 loglines', fa: '۵ لاگ‌لاین بنویس', effort: 'low', maxTokens: 800, prompt: (p, x) => `Write 5 distinct loglines (max 35 words each) for this idea: ${x || p?.logline || p?.title || 'a short film'}. Then say which is strongest and why in one line.` },
  { id: 'step-help', section: 'pipeline', en: 'Coach me through this step', fa: 'مرا در این مرحله راهنمایی کن', effort: 'low', maxTokens: 1500, prompt: (_p, x) => `Coach me through this filmmaking step for my project: ${x}. Give concrete actions, common mistakes and a mini checklist.` },
  { id: 'budget-review', section: 'budget', en: 'Review my budget', fa: 'بودجه‌ام را بررسی کن', effort: 'medium', maxTokens: 1800, prompt: (p) => `Review my budget. Lines:\n${(p?.budget.lines ?? []).map((l) => `${l.category} / ${l.description}: ${l.qty} ${l.unit} × ${l.rate}`).join('\n')}\nPoint out missing items, unrealistic numbers for my country and 5 ways to save money.` },
  { id: 'budget-save', section: 'budget', en: 'Ways to cut 20%', fa: 'راه‌های کاهش ۲۰٪ هزینه', effort: 'low', maxTokens: 1200, prompt: () => 'Suggest specific ways to cut my budget by 20% without hurting what is on screen.' },
  { id: 'schedule-review', section: 'schedule', en: 'Optimize my shoot schedule', fa: 'برنامه فیلمبرداری را بهینه کن', effort: 'medium', maxTokens: 1800, prompt: (p) => `Here are my scenes:\n${sceneDigest(p)}\nSuggest an efficient shooting order (group by location, day/night, cast availability) and flag risky days.` },
  { id: 'callsheet', section: 'schedule', en: 'Draft call-sheet notes', fa: 'یادداشت برگه احضار', effort: 'low', maxTokens: 900, prompt: (_p, x) => `Draft concise call-sheet safety and logistics notes for this shoot day: ${x || 'next shoot day'}.` },
  { id: 'script-notes', section: 'script', en: 'Give script notes', fa: 'نقد فیلمنامه', effort: 'medium', maxTokens: 2000, prompt: (p, x) => `Give professional script notes (structure, character, dialogue, pacing, producibility on my budget). Script excerpt:\n${(x || p?.script || '').slice(0, 6000)}` },
  { id: 'shotlist', section: 'script', en: 'Suggest a shot list', fa: 'لیست نما پیشنهاد بده', effort: 'low', maxTokens: 1500, prompt: (p, x) => `Suggest a shot list as a table (shot, size, angle, movement, lens mm, purpose) for scene: ${x || sceneDigest(p).split('\n')[0]}` },
  { id: 'casting-call', section: 'casting', en: 'Write a casting call', fa: 'آگهی فراخوان بازیگر بنویس', effort: 'low', maxTokens: 900, prompt: (p, x) => `Write a warm, professional casting call for ${x || 'the lead role'} in "${p?.title ?? 'my film'}". Include where to post it in my country.` },
  { id: 'audition-sides', section: 'casting', en: 'Audition tips & sides', fa: 'نکات تست بازیگری', effort: 'low', maxTokens: 1200, prompt: (_p, x) => `How should I run auditions for ${x || 'my lead roles'}? Include a short original audition side and what to look for.` },
  { id: 'explain-role', section: 'academy', en: 'Explain this role simply', fa: 'این نقش را ساده توضیح بده', effort: 'low', maxTokens: 1200, prompt: (_p, x) => `Teach me the film-crew role "${x}" for a beginner: daily work on set, key skills, how to start a career, and one exercise to practice.` },
  { id: 'quiz-me', section: 'academy', en: 'Quiz me', fa: 'از من آزمون بگیر', effort: 'low', maxTokens: 900, prompt: (_p, x) => `Ask me 3 short questions to test my understanding of ${x || 'filmmaking basics'}. Wait for my answers.` },
  { id: 'gear', section: 'tools', en: 'Recommend gear for my budget', fa: 'تجهیزات مناسب بودجه‌ام', effort: 'low', maxTokens: 1400, prompt: () => 'Recommend a camera, lens, light and sound kit for my project and budget, with cheaper alternatives available in my country.' },
];

export const actionsFor = (section: AISection) => QUICK_ACTIONS.filter((a) => a.section === section || a.section === 'general');

export function buildSystem(p: Project | undefined, lang: Lang, section: AISection): string {
  return `${SYSTEM_PROMPT}\n\n<project>\n${projectContext(p, lang)}\n</project>\nCurrent app section: ${section}.`;
}
