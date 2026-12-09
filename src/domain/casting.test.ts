import { describe, it, expect } from 'vitest';
import { castingCall, matchScore, nextStage, rankTalent, type CastingRole, type Talent } from './casting';

const role: CastingRole = { id: 'r', name: 'SARA', description: 'A determined archivist', gender: 'female', ageMin: 28, ageMax: 36, skills: ['Driving'], languages: ['Persian', 'English'] };
const t = (over: Partial<Talent>): Talent => ({ id: 'x', name: 'X', gender: 'female', ageMin: 28, ageMax: 35, skills: ['driving'], languages: ['persian', 'english'], city: 'Tehran', contact: '', ...over });

describe('casting', () => {
  it('perfect match scores 100 (case-insensitive skills)', () => expect(matchScore(role, t({}))).toBe(100));
  it('penalises gender mismatch, age gap and missing skills', () => {
    expect(matchScore(role, t({ gender: 'male' }))).toBe(80);
    expect(matchScore(role, t({ ageMin: 40, ageMax: 45 }))).toBe(68);
    expect(matchScore(role, t({ skills: [], languages: ['english'] }))).toBe(68);
  });
  it('"any" gender always matches', () => expect(matchScore({ ...role, gender: 'any' }, t({ gender: 'male' }))).toBe(100));
  it('ranks best first', () => {
    const ranked = rankTalent(role, [t({ id: 'a', ageMin: 50, ageMax: 60 }), t({ id: 'b' })]);
    expect(ranked.map((r) => r.talent.id)).toEqual(['b', 'a']);
  });
  it('advances through the audition funnel and stops at cast', () => {
    expect(nextStage('applied')).toBe('audition');
    expect(nextStage('offer')).toBe('cast');
    expect(nextStage('cast')).toBe('cast');
    expect(nextStage('passed')).toBe('passed');
  });
  it('writes a casting call', () => {
    const text = castingCall(role, { title: 'The Last Reel', format: 'short', city: 'Tehran' });
    expect(text).toContain('Role: SARA');
    expect(text).toContain('Female, playing age 28–36');
    expect(text).toContain('Location: Tehran');
    expect(text).not.toMatch(/\n{3}/);
  });
});
