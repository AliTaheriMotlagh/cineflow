import { describe, it, expect } from 'vitest';
import { addDays, autoSchedule, castForDay, dayLoad, daysBetween, formatDate, fromISO, nextWorkday, phaseTimeline } from './schedule';
import type { Scene } from './screenplay';

const sc = (number: number, location: string, eighths: number, time: Scene['time'] = 'DAY', characters: string[] = []): Scene => ({
  number, heading: '', intExt: 'INT', location, time, characters, lines: 0, eighths, synopsis: '',
});

describe('date helpers', () => {
  it('adds days across month boundaries', () => expect(addDays('2026-01-30', 3)).toBe('2026-02-02'));
  it('counts days between', () => expect(daysBetween('2026-03-01', '2026-03-31')).toBe(30));
  it('skips Friday for Iran', () => {
    // 2026-12-11 is a Friday
    expect(fromISO('2026-12-11').getDay()).toBe(5);
    expect(nextWorkday('2026-12-11', [5])).toBe('2026-12-12');
  });
  it('shows Jalali dates in Persian', () => {
    expect(formatDate('2026-03-21', 'fa', { year: 'numeric', month: 'long', day: 'numeric' })).toMatch(/فروردین/);
  });
});

describe('autoSchedule', () => {
  const scenes = [sc(1, 'HOUSE', 16), sc(2, 'PARK', 8), sc(3, 'HOUSE', 20), sc(4, 'HOUSE', 12, 'NIGHT'), sc(5, 'PARK', 24)];
  it('schedules every scene exactly once', () => {
    const days = autoSchedule(scenes, { startDate: '2026-06-01' });
    expect(days.flatMap((d) => d.sceneNumbers).sort()).toEqual([1, 2, 3, 4, 5]);
  });
  it('respects daily capacity', () => {
    const days = autoSchedule(scenes, { startDate: '2026-06-01', eighthsPerDay: 40 });
    days.forEach((d) => expect(dayLoad(d, scenes)).toBeLessThanOrEqual(40));
  });
  it('groups the same location together and separates night work', () => {
    const days = autoSchedule(scenes, { startDate: '2026-06-01', eighthsPerDay: 40 });
    expect(days[0].sceneNumbers).toEqual([1, 3]);
    const nightDay = days.find((d) => d.sceneNumbers.includes(4))!;
    expect(nightDay.sceneNumbers).toEqual([4]);
    expect(nightDay.callTime).toBe('14:00');
  });
  it('gives oversized scenes their own day and skips days off', () => {
    const days = autoSchedule([sc(1, 'A', 60), sc(2, 'A', 8)], { startDate: '2026-12-10', eighthsPerDay: 40, daysOff: [5] });
    expect(days).toHaveLength(2);
    expect(days.map((d) => d.date)).toEqual(['2026-12-10', '2026-12-12']);
  });
  it('lists cast per day', () => {
    const s = [sc(1, 'A', 8, 'DAY', ['SARA']), sc(2, 'A', 8, 'DAY', ['KIAN', 'SARA'])];
    expect(castForDay(autoSchedule(s, { startDate: '2026-01-01' })[0], s)).toEqual(['SARA', 'KIAN']);
  });
});

describe('phaseTimeline', () => {
  it('creates 5 contiguous phases', () => {
    const t = phaseTimeline('2026-01-01', 'short');
    expect(t.map((p) => p.phaseId)).toEqual(['development', 'preproduction', 'production', 'postproduction', 'distribution']);
    for (let i = 1; i < t.length; i++) expect(daysBetween(t[i - 1].end, t[i].start)).toBe(1);
  });
  it('sizes production by shoot days', () => {
    expect(phaseTimeline('2026-01-01', 'feature', 24).find((p) => p.phaseId === 'production')!.weeks).toBe(5);
  });
});
