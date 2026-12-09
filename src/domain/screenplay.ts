/**
 * Lightweight screenplay parser for Fountain-style text (https://fountain.io) with Persian support.
 * Scene headings: INT. / EXT. / INT./EXT. / I/E / EST., a forced ".HEADING", or Persian "داخلی"/"خارجی".
 * Character cues: an ALL-CAPS line before dialogue, or a forced "@Name" (use this for Persian names).
 */
export type IntExt = 'INT' | 'EXT' | 'INT/EXT';
export type TimeOfDay = 'DAY' | 'NIGHT' | 'DAWN' | 'DUSK' | 'CONTINUOUS' | 'OTHER';

export interface Scene {
  number: number;
  heading: string;
  intExt: IntExt;
  location: string;
  time: TimeOfDay;
  characters: string[];
  lines: number;
  /** Length in eighths of a page — the industry unit for scheduling. */
  eighths: number;
  synopsis: string;
}

export interface CharacterStat {
  name: string;
  scenes: number[];
  dialogueLines: number;
}

export interface Breakdown {
  scenes: Scene[];
  characters: CharacterStat[];
  locations: { name: string; scenes: number[] }[];
  totalEighths: number;
  pages: number;
}

export const LINES_PER_PAGE = 55;

const HEADING_RE = /^(?:\d+\s*[.)]?\s*)?(INT\.?\/EXT\.?|EXT\.?\/INT\.?|I\/E\.?|INT\.?|EXT\.?|EST\.?)\s+(.+)$/i;
const FA_HEADING_RE = /^(?:[\d۰-۹]+\s*[.)-]?\s*)?(داخلی\s*[\/-]\s*خارجی|داخلی|خارجی)[\s.\-–:]+(.+)$/;
const TRANSITION_RE = /^[A-Z\s]+TO:$|^FADE (IN|OUT)[:.]?$|^CUT TO BLACK\.?$/;

const TIME_WORDS: [RegExp, TimeOfDay][] = [
  [/\b(NIGHT|EVENING)\b|شب/i, 'NIGHT'],
  [/\b(DAWN|MORNING|SUNRISE)\b|سحر|صبح|طلوع/i, 'DAWN'],
  [/\b(DUSK|SUNSET|MAGIC HOUR)\b|غروب|عصر/i, 'DUSK'],
  [/\bCONTINUOUS\b|ادامه/i, 'CONTINUOUS'],
  [/\bDAY\b|روز/i, 'DAY'],
];

export function parseHeading(line: string): Pick<Scene, 'intExt' | 'location' | 'time'> | null {
  const t = line.trim();
  let prefix: string;
  let rest: string;
  const m = HEADING_RE.exec(t);
  const fa = FA_HEADING_RE.exec(t);
  if (m) {
    prefix = m[1].toUpperCase();
    rest = m[2];
  } else if (fa) {
    prefix = fa[1].includes('خارجی') && fa[1].includes('داخلی') ? 'I/E' : fa[1] === 'خارجی' ? 'EXT' : 'INT';
    rest = fa[2];
  } else if (/^\.[^.\s]/.test(t)) {
    prefix = '';
    rest = t.slice(1);
  } else return null;

  const intExt: IntExt = /\/|I\/E/.test(prefix) ? 'INT/EXT' : prefix.startsWith('EXT') || prefix.startsWith('EST') ? 'EXT' : 'INT';
  const parts = rest.split(/\s+[-–—]\s+|\s*[-–—]\s*(?=[^-–—]*$)/);
  const timePart = parts.length > 1 ? parts[parts.length - 1] : '';
  const time = TIME_WORDS.find(([re]) => re.test(timePart))?.[1] ?? (timePart ? 'OTHER' : 'DAY');
  const location = (parts.length > 1 ? parts.slice(0, -1).join(' - ') : rest).replace(/#\d+#$/, '').trim().toUpperCase();
  return { intExt, location, time };
}

function cueName(line: string): string | null {
  const t = line.trim();
  if (t.startsWith('@')) return t.slice(1).replace(/\(.*?\)/g, '').replace(/\^$/, '').trim() || null;
  if (t.length < 2 || t.length > 40) return null;
  if (TRANSITION_RE.test(t) || t.startsWith('!') || t.startsWith('>')) return null;
  const name = t.replace(/\s*\(.*?\)\s*/g, '').replace(/\^$/, '').trim();
  if (!/[A-Z]/.test(name)) return null;
  return name === name.toUpperCase() && /^[A-Z0-9 .'\-#]+$/.test(name) ? name : null;
}

export function parseScreenplay(text: string): Breakdown {
  const rawLines = text.replace(/\r\n?/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '').split('\n');
  const scenes: Scene[] = [];
  const chars = new Map<string, CharacterStat>();
  let cur: Scene | null = null;

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    const prevBlank = i === 0 || rawLines[i - 1].trim() === '';
    const nextLine = rawLines[i + 1]?.trim() ?? '';
    const head = prevBlank ? parseHeading(line) : null;
    if (head) {
      cur = { number: scenes.length + 1, heading: line.trim().replace(/^\./, ''), ...head, characters: [], lines: 1, eighths: 1, synopsis: '' };
      scenes.push(cur);
      continue;
    }
    if (!cur) continue;
    cur.lines++;
    const trimmed = line.trim();
    if (trimmed.startsWith('=') && !trimmed.startsWith('===')) cur.synopsis = trimmed.slice(1).trim();
    const name = prevBlank && nextLine !== '' ? cueName(line) : null;
    if (name) {
      if (!cur.characters.includes(name)) cur.characters.push(name);
      const st = chars.get(name) ?? { name, scenes: [], dialogueLines: 0 };
      if (!st.scenes.includes(cur.number)) st.scenes.push(cur.number);
      let j = i + 1;
      while (j < rawLines.length && rawLines[j].trim() !== '') {
        if (!rawLines[j].trim().startsWith('(')) st.dialogueLines++;
        j++;
      }
      chars.set(name, st);
    } else if (!cur.synopsis && trimmed && !trimmed.startsWith('(') && cur.lines <= 4) {
      cur.synopsis = trimmed.slice(0, 120);
    }
  }
  // Trailing blank lines should not inflate the last scene
  for (const s of scenes) s.eighths = Math.max(1, Math.round((s.lines / LINES_PER_PAGE) * 8));

  const locMap = new Map<string, number[]>();
  for (const s of scenes) locMap.set(s.location, [...(locMap.get(s.location) ?? []), s.number]);
  const totalEighths = scenes.reduce((a, s) => a + s.eighths, 0);
  return {
    scenes,
    characters: [...chars.values()].sort((a, b) => b.scenes.length - a.scenes.length || b.dialogueLines - a.dialogueLines),
    locations: [...locMap].map(([name, sc]) => ({ name, scenes: sc })).sort((a, b) => b.scenes.length - a.scenes.length),
    totalEighths,
    pages: Math.round((totalEighths / 8) * 10) / 10,
  };
}

/** 13 eighths → "1 5/8". */
export function formatEighths(e: number): string {
  const whole = Math.floor(e / 8);
  const rem = e % 8;
  if (!whole) return `${rem}/8`;
  return rem ? `${whole} ${rem}/8` : `${whole}`;
}

export const SAMPLE_SCRIPT = `Title: The Last Reel
Author: CineFlow Sample

INT. OLD CINEMA - PROJECTION BOOTH - NIGHT

= Sara finds the reel her father never screened.

Dust hangs in the beam of a flashlight. SARA (30s), determined, pushes open the booth door.

SARA
Dad? Are you up here?

She finds a film can labelled in faded ink.

SARA (CONT'D)
"Do not project." Of course.

EXT. CITY STREET - DAY

Traffic roars. Sara hurries along, the film can under her arm. KIAN (40s), a projectionist, follows.

KIAN
You can't just take it!

SARA
It's my father's film. I can do whatever I want.

INT. KIAN'S WORKSHOP - DAY

Splicers, lamps, a Steenbeck editing table. Kian threads the reel.

KIAN
If this is what I think it is, we need to be careful.

SARA
Then be careful. But play it.

EXT. ROOFTOP - DUSK

The city glows. Sara and Kian project the film onto a white sheet.

SARA
He was telling us where he went.

داخلی - خانه مادربزرگ - شب

@مادربزرگ
فیلم رو پیدا کردی؟

@SARA
Yes. And now I understand.
`;
