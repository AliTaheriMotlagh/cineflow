import { describe, it, expect } from 'vitest';
import { depthOfField, framesToTimecode, letterbox, minutesToClock, shutterSpeed, storageGB, sunTimes, timecodeToFrames } from './calculators';

describe('calculators', () => {
  it('depth of field: 50mm f/2 at 3m ≈ 2.83–3.19 m', () => {
    const d = depthOfField({ focalMm: 50, aperture: 2, distanceM: 3 });
    expect(d.nearM).toBeCloseTo(2.83, 2);
    expect(d.farM).toBeCloseTo(3.19, 2);
    expect(d.hyperfocalM).toBeCloseTo(50.05, 1);
  });
  it('depth of field reaches infinity beyond hyperfocal', () => {
    expect(depthOfField({ focalMm: 24, aperture: 11, distanceM: 5 }).farM).toBe(Infinity);
  });
  it('storage: 1 hour ProRes HQ 4K ≈ 318 GB', () => expect(storageGB({ bitrateMbps: 707, minutes: 60 })).toBeCloseTo(318.15, 1));
  it('180° shutter at 24fps = 1/48', () => expect(1 / shutterSpeed(24)).toBe(48));
  it('timecode round trip', () => {
    expect(framesToTimecode(86400 + 25, 24)).toBe('01:00:01:01');
    expect(timecodeToFrames('01:00:01:01', 24)).toBe(86425);
    expect(timecodeToFrames('00:00:00:30', 24)).toBeNaN();
    expect(timecodeToFrames('bad', 24)).toBeNaN();
  });
  it('letterbox 2.39 in 1920×1080', () => {
    expect(letterbox(1920, 1080, 2.39)).toEqual({ kind: 'letterbox', bar: 138, activeW: 1920, activeH: 803 });
    expect(letterbox(1920, 1080, 4 / 3).kind).toBe('pillarbox');
  });
  it('sun times for Tehran are plausible (summer days longer)', () => {
    const june = sunTimes('2026-06-21', 35.69, 51.39, 3.5)!;
    const dec = sunTimes('2026-12-21', 35.69, 51.39, 3.5)!;
    // Iran has no daylight saving since 2022, so summer sunrise in Tehran is ~04:48 IRST
    expect(minutesToClock(june.sunrise)).toMatch(/^04:4/);
    expect(minutesToClock(dec.sunset)).toMatch(/^16:/);
    expect(june.dayLengthMin).toBeGreaterThan(dec.dayLengthMin + 120);
  });
});
