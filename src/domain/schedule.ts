import type { Scene, TimeOfDay } from './screenplay';
import type { FilmFormat } from './budget';
import { uid } from './id';

export interface ShootDay {
  id: string;
  date: string; // YYYY-MM-DD
  sceneNumbers: number[];
  callTime: string; // HH:MM
  notes: string;
}

export const toISO = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
export const fromISO = (s: string): Date => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export function addDays(iso: string, n: number): string {
  const d = fromISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}
export const daysBetween = (a: string, b: string): number => Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / 86_400_000);

/** Next working date on/after `iso`, skipping regional days off (e.g. Friday in Iran). */
export function nextWorkday(iso: string, daysOff: number[]): string {
  let d = iso;
  for (let i = 0; i < 7 && daysOff.includes(fromISO(d).getDay()); i++) d = addDays(d, 1);
  return d;
}

const TIME_ORDER: Record<TimeOfDay, number> = { DAWN: 0, DAY: 1, CONTINUOUS: 1, OTHER: 2, DUSK: 3, NIGHT: 4 };

export interface AutoScheduleOptions {
  startDate: string;
  /** Capacity per day in eighths of a page (5 pages = 40). */
  eighthsPerDay?: number;
  daysOff?: number[];
}

/**
 * Groups scenes by location (company moves are expensive), then by day/night so the crew
 * does not flip schedules, then packs them into days by page count. A scene longer than a
 * day's capacity gets its own day.
 */
export function autoSchedule(scenes: Scene[], opts: AutoScheduleOptions): ShootDay[] {
  const cap = opts.eighthsPerDay ?? 40;
  const daysOff = opts.daysOff ?? [];
  const locFirstSeen = new Map<string, number>();
  scenes.forEach((s) => !locFirstSeen.has(s.location) && locFirstSeen.set(s.location, s.number));
  const locSize = new Map<string, number>();
  scenes.forEach((s) => locSize.set(s.location, (locSize.get(s.location) ?? 0) + s.eighths));

  const sorted = [...scenes].sort(
    (a, b) =>
      (locSize.get(b.location)! - locSize.get(a.location)!) ||
      (locFirstSeen.get(a.location)! - locFirstSeen.get(b.location)!) ||
      (a.intExt === b.intExt ? 0 : a.intExt === 'EXT' ? -1 : 1) ||
      TIME_ORDER[a.time] - TIME_ORDER[b.time] ||
      a.number - b.number,
  );

  const days: ShootDay[] = [];
  let date = nextWorkday(opts.startDate, daysOff);
  let curr: { scenes: number[]; load: number; loc: string; night: boolean } | null = null;
  const flush = () => {
    if (!curr) return;
    days.push({ id: uid('d'), date, sceneNumbers: curr.scenes, callTime: curr.night ? '14:00' : '07:00', notes: curr.loc });
    date = nextWorkday(addDays(date, 1), daysOff);
    curr = null;
  };
  for (const s of sorted) {
    const night = s.time === 'NIGHT';
    const fits = curr && curr.load + s.eighths <= cap && curr.night === night && (curr.loc === s.location || curr.load + s.eighths <= cap * 0.75);
    if (!fits) {
      flush();
      curr = { scenes: [], load: 0, loc: s.location, night };
    }
    curr!.scenes.push(s.number);
    curr!.load += s.eighths;
  }
  flush();
  return days;
}

export interface PhaseSpan {
  phaseId: 'development' | 'preproduction' | 'production' | 'postproduction' | 'distribution';
  start: string;
  end: string;
  weeks: number;
}

const PHASE_WEEKS: Record<FilmFormat, [number, number, number, number, number]> = {
  short: [3, 3, 1, 4, 12],
  feature: [12, 10, 5, 20, 26],
  documentary: [8, 6, 8, 16, 26],
  music_video: [1, 2, 1, 2, 4],
  commercial: [1, 2, 1, 2, 2],
  series_episode: [6, 4, 2, 6, 8],
};

/** Default project timeline by format; production weeks adapt to the planned shoot days. */
export function phaseTimeline(startDate: string, format: FilmFormat, shootDays?: number): PhaseSpan[] {
  const ids: PhaseSpan['phaseId'][] = ['development', 'preproduction', 'production', 'postproduction', 'distribution'];
  const weeks = [...PHASE_WEEKS[format]];
  if (shootDays) weeks[2] = Math.max(1, Math.ceil(shootDays / 5));
  let cursor = startDate;
  return ids.map((phaseId, i) => {
    const start = cursor;
    const end = addDays(start, weeks[i] * 7 - 1);
    cursor = addDays(end, 1);
    return { phaseId, start, end, weeks: weeks[i] };
  });
}

export function dayLoad(day: ShootDay, scenes: Scene[]): number {
  const map = new Map(scenes.map((s) => [s.number, s.eighths]));
  return day.sceneNumbers.reduce((a, n) => a + (map.get(n) ?? 0), 0);
}

export function castForDay(day: ShootDay, scenes: Scene[]): string[] {
  const set = new Set<string>();
  for (const n of day.sceneNumbers) scenes.find((s) => s.number === n)?.characters.forEach((c) => set.add(c));
  return [...set];
}

export function formatDate(iso: string, lang: 'en' | 'fa', opts: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' }): string {
  // Persian UI shows the Solar Hijri (Jalali) calendar automatically.
  return new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR-u-ca-persian' : 'en-US', opts).format(fromISO(iso));
}
