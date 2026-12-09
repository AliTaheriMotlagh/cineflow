/** Rough-cut and subtitle logic for the Editing room. Times are in seconds. */
import { framesToTimecode } from './calculators';

export interface Clip {
  id: string;
  name: string;
  /** Source duration in seconds (0 until media metadata loads). */
  duration: number;
  in: number;
  out: number;
  note: string;
  circled: boolean;
  /** "name:size" so the same file can be re-linked after a reload. */
  mediaKey: string;
}

export interface Subtitle {
  id: string;
  start: number;
  end: number;
  text: string;
}

export const clipLength = (c: Pick<Clip, 'in' | 'out'>) => Math.max(0, c.out - c.in);

export function sequenceDuration(seq: string[], clips: Clip[]): number {
  const map = new Map(clips.map((c) => [c.id, c]));
  return seq.reduce((a, id) => a + clipLength(map.get(id) ?? { in: 0, out: 0 }), 0);
}

/** Which clip (and local time) plays at sequence time t — for the timeline playhead. */
export function locateInSequence(seq: string[], clips: Clip[], t: number): { index: number; local: number } | null {
  const map = new Map(clips.map((c) => [c.id, c]));
  let acc = 0;
  for (let i = 0; i < seq.length; i++) {
    const c = map.get(seq[i]);
    if (!c) continue;
    const len = clipLength(c);
    if (t < acc + len) return { index: i, local: c.in + (t - acc) };
    acc += len;
  }
  return null;
}

export function moveItem<T>(arr: T[], from: number, to: number): T[] {
  if (to < 0 || to >= arr.length || from === to) return arr;
  const next = [...arr];
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
}

/** CMX 3600 EDL — imports into DaVinci Resolve, Premiere and Avid. */
export function toEDL(title: string, seq: string[], clips: Clip[], fps = 24): string {
  const map = new Map(clips.map((c) => [c.id, c]));
  const lines = [`TITLE: ${title.replace(/[^\x20-\x7E]/g, '_') || 'CINEFLOW'}`, 'FCM: NON-DROP FRAME', ''];
  let rec = 3600 * fps; // record starts at 01:00:00:00
  let n = 1;
  for (const id of seq) {
    const c = map.get(id);
    if (!c) continue;
    const srcIn = Math.round(c.in * fps);
    const srcOut = Math.round(c.out * fps);
    const len = srcOut - srcIn;
    const reel = c.name.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9_]/g, '').slice(0, 8).toUpperCase() || 'AX';
    lines.push(
      `${String(n).padStart(3, '0')}  ${reel.padEnd(8)} V     C        ${framesToTimecode(srcIn, fps)} ${framesToTimecode(srcOut, fps)} ${framesToTimecode(rec, fps)} ${framesToTimecode(rec + len, fps)}`,
      `* FROM CLIP NAME: ${c.name}`,
      ...(c.note ? [`* COMMENT: ${c.note.replace(/\n/g, ' ')}`] : []),
      '',
    );
    rec += len;
    n++;
  }
  return lines.join('\n');
}

const p = (n: number, w = 2) => String(Math.floor(n)).padStart(w, '0');

/** 3723.5 → "01:02:03,500" */
export function srtTime(sec: number): string {
  const ms = Math.max(0, Math.round(sec * 1000));
  return `${p(ms / 3_600_000)}:${p((ms / 60_000) % 60)}:${p((ms / 1000) % 60)},${p(ms % 1000, 3)}`;
}

export function parseSrtTime(s: string): number {
  const m = /(\d+):(\d{2}):(\d{2})[,.](\d{1,3})/.exec(s);
  if (!m) return NaN;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4].padEnd(3, '0')) / 1000;
}

export function toSRT(subs: Subtitle[]): string {
  return [...subs]
    .sort((a, b) => a.start - b.start)
    .map((s, i) => `${i + 1}\n${srtTime(s.start)} --> ${srtTime(s.end)}\n${s.text.trim()}\n`)
    .join('\n');
}

export function parseSRT(text: string, makeId: () => string): Subtitle[] {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/^﻿/, '')
    .split(/\n{2,}/)
    .map((block) => {
      const lines = block.trim().split('\n');
      const ti = lines.findIndex((l) => l.includes('-->'));
      if (ti < 0) return null;
      const [a, b] = lines[ti].split('-->');
      const start = parseSrtTime(a);
      const end = parseSrtTime(b);
      if (Number.isNaN(start) || Number.isNaN(end)) return null;
      return { id: makeId(), start, end, text: lines.slice(ti + 1).join('\n') };
    })
    .filter((x): x is Subtitle => x !== null);
}

export const subtitleAt = (subs: Subtitle[], t: number) => subs.find((s) => t >= s.start && t <= s.end);

/** Warn when subtitles are too fast to read (> 17 chars/second is a common festival limit). */
export const readingSpeed = (s: Subtitle) => s.text.replace(/\s+/g, '').length / Math.max(0.1, s.end - s.start);
