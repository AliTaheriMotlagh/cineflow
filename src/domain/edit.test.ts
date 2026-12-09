import { describe, it, expect } from 'vitest';
import { locateInSequence, moveItem, parseSRT, parseSrtTime, readingSpeed, sequenceDuration, srtTime, subtitleAt, toEDL, toSRT, type Clip } from './edit';

const clip = (id: string, inn: number, out: number, name = `${id}.mov`): Clip => ({ id, name, duration: 60, in: inn, out, note: '', circled: false, mediaKey: name });
const clips = [clip('a', 2, 7), clip('b', 10, 13), clip('c', 0, 4)];

describe('rough cut', () => {
  it('sums the sequence duration', () => expect(sequenceDuration(['a', 'b', 'c'], clips)).toBe(12));
  it('locates the playhead across clips', () => {
    expect(locateInSequence(['a', 'b'], clips, 6)).toEqual({ index: 1, local: 11 });
    expect(locateInSequence(['a', 'b'], clips, 99)).toBeNull();
  });
  it('reorders items safely', () => {
    expect(moveItem([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
    expect(moveItem([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
  });
  it('exports a CMX3600 EDL with record timecode starting at 01:00:00:00', () => {
    const edl = toEDL('My Film', ['a', 'b'], clips, 24);
    expect(edl).toContain('TITLE: My Film');
    expect(edl).toContain('001  A        V     C        00:00:02:00 00:00:07:00 01:00:00:00 01:00:05:00');
    expect(edl).toContain('002  B        V     C        00:00:10:00 00:00:13:00 01:00:05:00 01:00:08:00');
    expect(edl).toContain('* FROM CLIP NAME: b.mov');
  });
});

describe('subtitles', () => {
  it('formats and parses SRT time', () => {
    expect(srtTime(3723.5)).toBe('01:02:03,500');
    expect(parseSrtTime('01:02:03,500')).toBe(3723.5);
  });
  it('round-trips SRT including Persian text', () => {
    let n = 0;
    const subs = [{ id: 'x', start: 4, end: 6, text: 'سلام، حالت چطوره؟' }, { id: 'y', start: 1, end: 3.25, text: 'Hello' }];
    const srt = toSRT(subs);
    expect(srt.startsWith('1\n00:00:01,000 --> 00:00:03,250\nHello')).toBe(true);
    const back = parseSRT(srt, () => `id${n++}`);
    expect(back.map((s) => [s.start, s.end, s.text])).toEqual([[1, 3.25, 'Hello'], [4, 6, 'سلام، حالت چطوره؟']]);
  });
  it('finds the active subtitle and reading speed', () => {
    const s = [{ id: '1', start: 1, end: 2, text: 'abcdefghijklmnopqrstuvwxyz' }];
    expect(subtitleAt(s, 1.5)?.id).toBe('1');
    expect(subtitleAt(s, 3)).toBeUndefined();
    expect(readingSpeed(s[0])).toBe(26);
  });
});
