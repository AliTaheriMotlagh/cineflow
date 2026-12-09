export type Gender = 'female' | 'male' | 'any';
export type AuditionStage = 'applied' | 'audition' | 'callback' | 'offer' | 'cast' | 'passed';

export const STAGES: { id: AuditionStage; en: string; fa: string }[] = [
  { id: 'applied', en: 'Applied', fa: 'درخواست' },
  { id: 'audition', en: 'Audition', fa: 'تست بازیگری' },
  { id: 'callback', en: 'Callback', fa: 'تست مجدد' },
  { id: 'offer', en: 'Offer', fa: 'پیشنهاد' },
  { id: 'cast', en: 'Cast ✓', fa: 'انتخاب شد ✓' },
  { id: 'passed', en: 'Passed', fa: 'رد شد' },
];

export interface Talent {
  id: string;
  name: string;
  gender: Gender;
  ageMin: number;
  ageMax: number;
  skills: string[];
  languages: string[];
  city: string;
  contact: string;
  reel?: string;
  notes?: string;
}

export interface CastingRole {
  id: string;
  name: string;
  description: string;
  gender: Gender;
  ageMin: number;
  ageMax: number;
  skills: string[];
  languages: string[];
}

export interface Audition {
  id: string;
  roleId: string;
  talentId: string;
  stage: AuditionStage;
  rating?: number; // 1–5
  note?: string;
}

const norm = (s: string) => s.trim().toLowerCase();

/**
 * Scores 0–100 how well a performer fits a role: playing age overlap (40), gender (20),
 * required skills (25) and languages (15). Gender 'any' always matches.
 */
export function matchScore(role: CastingRole, t: Talent): number {
  let score = 0;
  const overlap = Math.min(role.ageMax, t.ageMax) - Math.max(role.ageMin, t.ageMin);
  // Full marks when the playing ranges overlap; partial credit for a near miss (8 pts lost per year).
  if (overlap >= 0) score += 40;
  else score += Math.max(0, 40 - Math.abs(overlap) * 8);
  if (role.gender === 'any' || t.gender === 'any' || role.gender === t.gender) score += 20;
  const has = (need: string[], got: string[]) => {
    if (!need.length) return 1;
    const g = new Set(got.map(norm));
    return need.filter((n) => g.has(norm(n))).length / need.length;
  };
  score += 25 * has(role.skills, t.skills);
  score += 15 * has(role.languages, t.languages);
  return Math.round(score);
}

export function rankTalent(role: CastingRole, talents: Talent[]): { talent: Talent; score: number }[] {
  return talents.map((talent) => ({ talent, score: matchScore(role, talent) })).sort((a, b) => b.score - a.score);
}

export function nextStage(s: AuditionStage): AuditionStage {
  const flow: AuditionStage[] = ['applied', 'audition', 'callback', 'offer', 'cast'];
  const i = flow.indexOf(s);
  return i < 0 || i === flow.length - 1 ? s : flow[i + 1];
}

export function castingCall(role: CastingRole, project: { title: string; format: string; city?: string; dates?: string }): string {
  const g = role.gender === 'any' ? 'Any gender' : role.gender === 'female' ? 'Female' : 'Male';
  return [
    `CASTING CALL — "${project.title}" (${project.format.replace('_', ' ')})`,
    '',
    `Role: ${role.name}`,
    `${g}, playing age ${role.ageMin}–${role.ageMax}`,
    role.description && `About the role: ${role.description}`,
    role.skills.length ? `Skills: ${role.skills.join(', ')}` : '',
    role.languages.length ? `Languages: ${role.languages.join(', ')}` : '',
    project.city ? `Location: ${project.city}` : '',
    project.dates ? `Shoot dates: ${project.dates}` : '',
    '',
    'To apply: send a recent headshot, a short self-tape (under 2 minutes) and your contact details.',
  ]
    .filter((x): x is string => typeof x === 'string')
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
}
