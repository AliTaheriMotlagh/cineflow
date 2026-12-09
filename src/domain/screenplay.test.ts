import { describe, it, expect } from 'vitest';
import { formatEighths, parseHeading, parseScreenplay, SAMPLE_SCRIPT } from './screenplay';

describe('parseHeading', () => {
  it.each([
    ['INT. KITCHEN - DAY', 'INT', 'KITCHEN', 'DAY'],
    ['EXT. ROOFTOP - NIGHT', 'EXT', 'ROOFTOP', 'NIGHT'],
    ['INT./EXT. CAR - MOVING - DUSK', 'INT/EXT', 'CAR - MOVING', 'DUSK'],
    ['I/E VAN - DAY', 'INT/EXT', 'VAN', 'DAY'],
    ['int. x-ray room - morning', 'INT', 'X-RAY ROOM', 'DAWN'],
    ['12. EXT. PARK - CONTINUOUS', 'EXT', 'PARK', 'CONTINUOUS'],
    ['.FLASHBACK - THE WAR', 'INT', 'FLASHBACK', 'OTHER'],
    ['داخلی - آشپزخانه - شب', 'INT', 'آشپزخانه', 'NIGHT'],
    ['خارجی. خیابان - روز', 'EXT', 'خیابان', 'DAY'],
  ])('%s', (line, intExt, location, time) => {
    expect(parseHeading(line)).toEqual({ intExt, location, time });
  });
  it('rejects non-headings', () => {
    expect(parseHeading('She walks into the kitchen.')).toBeNull();
    expect(parseHeading('INTERIOR DESIGN IS HARD')).toBeNull();
    expect(parseHeading('...and then')).toBeNull();
  });
});

describe('parseScreenplay', () => {
  const bd = parseScreenplay(SAMPLE_SCRIPT);
  it('finds all scenes including Persian ones', () => {
    expect(bd.scenes).toHaveLength(5);
    expect(bd.scenes[4].location).toBe('خانه مادربزرگ');
  });
  it('detects characters from caps cues, extensions and @ forced names', () => {
    const names = bd.characters.map((c) => c.name);
    expect(names).toEqual(expect.arrayContaining(['SARA', 'KIAN', 'مادربزرگ']));
    expect(names).not.toContain("SARA (CONT'D)");
    expect(bd.characters[0].name).toBe('SARA');
  });
  it('tracks characters per scene', () => {
    expect(bd.scenes[0].characters).toEqual(['SARA']);
    expect(bd.scenes[1].characters).toEqual(['KIAN', 'SARA']);
  });
  it('reads synopsis lines (=) and groups locations', () => {
    expect(bd.scenes[0].synopsis).toMatch(/Sara finds the reel/);
    expect(bd.locations.map((l) => l.name)).toContain('ROOFTOP');
  });
  it('measures length in eighths (min 1)', () => {
    expect(bd.scenes.every((s) => s.eighths >= 1)).toBe(true);
    expect(bd.totalEighths).toBe(bd.scenes.reduce((a, s) => a + s.eighths, 0));
  });
  it('ignores transitions and boneyard comments', () => {
    const r = parseScreenplay('INT. ROOM - DAY\n\nCUT TO:\n\n/* EXT. HIDDEN - DAY */\n\nBOB\nHi.\n');
    expect(r.scenes).toHaveLength(1);
    expect(r.characters.map((c) => c.name)).toEqual(['BOB']);
  });
  it('returns empty breakdown for empty text', () => {
    expect(parseScreenplay('').scenes).toEqual([]);
  });
});

describe('formatEighths', () => {
  it.each([[1, '1/8'], [8, '1'], [13, '1 5/8'], [40, '5']])('%i → %s', (e, s) => expect(formatEighths(e)).toBe(s));
});
