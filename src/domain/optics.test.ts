import { describe, it, expect } from 'vitest';
import { backgroundBlur, colourCast, frameFraction, fullFrameEquivalent, horizontalFov, kelvinToRGB, lensFeel, polar, ratioToStops, rejectionDb } from './optics';

describe('optics', () => {
  it('field of view: 50mm on full frame ≈ 39.6°, 24mm ≈ 73.7°', () => {
    expect(horizontalFov(50, 36)).toBeCloseTo(39.6, 1);
    expect(horizontalFov(24, 36)).toBeCloseTo(73.7, 1);
  });
  it('crop factor equivalents', () => {
    expect(fullFrameEquivalent(35, 24.9)).toBeCloseTo(50.6, 1);
    expect(lensFeel(24)).toBe('wide');
    expect(lensFeel(50)).toBe('normal');
    expect(lensFeel(85)).toBe('tele');
  });
  it('frame fraction is 1 for the reference and shrinks for longer lenses', () => {
    expect(frameFraction(90, 90)).toBe(1);
    expect(frameFraction(horizontalFov(100, 36), horizontalFov(50, 36))).toBeCloseTo(0.5, 1);
  });
  it('background blur grows with focal length and wider aperture', () => {
    const a = backgroundBlur(50, 1.4, 2, 36);
    expect(backgroundBlur(85, 1.4, 2, 36)).toBeGreaterThan(a);
    expect(backgroundBlur(50, 8, 2, 36)).toBeLessThan(a);
  });
  it('mic patterns: cardioid null at rear, omni equal, supercardioid rejects sides', () => {
    expect(polar('cardioid', Math.PI)).toBeCloseTo(0);
    expect(polar('omni', 2)).toBe(1);
    expect(rejectionDb('cardioid', 90)).toBeCloseTo(-6, 0);
    expect(rejectionDb('supercardioid', 90)).toBeLessThan(-8);
    expect(rejectionDb('shotgun', 90)).toBeLessThan(rejectionDb('cardioid', 90));
  });
  it('kelvin colours: tungsten warm, daylight near white, shade blue', () => {
    const [r, , b] = kelvinToRGB(3200);
    expect(r).toBe(255);
    expect(b).toBeLessThan(200);
    expect(kelvinToRGB(6600)).toEqual([255, 255, 255]);
    expect(kelvinToRGB(10000)[2]).toBe(255);
  });
  it('matched white balance is neutral; tungsten light on daylight balance looks orange', () => {
    expect(colourCast(5600, 5600)).toEqual([255, 255, 255]);
    const [r, , b] = colourCast(3200, 5600);
    expect(r).toBeGreaterThan(b + 60);
  });
  it('lighting ratio to stops', () => expect(ratioToStops(4)).toBe(2));
});
