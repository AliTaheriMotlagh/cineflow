/** Optics & light maths for the Gear Lab visual simulators. */
const deg = (r: number) => (r * 180) / Math.PI;

/** Horizontal field of view in degrees. */
export const horizontalFov = (focalMm: number, sensorWidthMm: number) => deg(2 * Math.atan(sensorWidthMm / (2 * focalMm)));

/** Full-frame equivalent focal length (36 mm wide reference). */
export const fullFrameEquivalent = (focalMm: number, sensorWidthMm: number) => (focalMm * 36) / sensorWidthMm;

/** How much of a reference view (given its own FOV) a lens shows: 1 = same, 0.5 = half the width. */
export const frameFraction = (fovDeg: number, referenceFovDeg: number) =>
  Math.min(1, Math.tan((fovDeg * Math.PI) / 360) / Math.tan((referenceFovDeg * Math.PI) / 360));

/**
 * Background blur disc for a subject at `subjectM` and background at infinity,
 * as a fraction of the frame width (so it is comparable across sensors).
 */
export function backgroundBlur(focalMm: number, aperture: number, subjectM: number, sensorWidthMm: number) {
  const s = subjectM * 1000;
  const disc = (focalMm * focalMm) / (aperture * Math.max(1, s - focalMm));
  return disc / sensorWidthMm;
}

export type LensFeel = 'wide' | 'normal' | 'tele';
export const lensFeel = (ffEquivalent: number): LensFeel => (ffEquivalent < 35 ? 'wide' : ffEquivalent <= 60 ? 'normal' : 'tele');

/** Polar pickup pattern r(θ) in 0..1 — first-order patterns r = a + (1-a)·cosθ; shotgun is a narrowed supercardioid. */
export type Pattern = 'omni' | 'cardioid' | 'supercardioid' | 'hypercardioid' | 'figure8' | 'shotgun';
const A: Record<Exclude<Pattern, 'shotgun'>, number> = { omni: 1, cardioid: 0.5, supercardioid: 0.37, hypercardioid: 0.25, figure8: 0 };
export function polar(p: Pattern, thetaRad: number): number {
  if (p === 'shotgun') {
    const base = Math.abs(0.37 + 0.63 * Math.cos(thetaRad));
    return Math.pow(base, 2.2) * (Math.cos(thetaRad) > 0 ? 1 : 0.45);
  }
  return Math.abs(A[p] + (1 - A[p]) * Math.cos(thetaRad));
}
/** Sensitivity relative to on-axis, in dB (−∞ clamped to −40). */
export const rejectionDb = (p: Pattern, thetaDeg: number) => Math.max(-40, 20 * Math.log10(Math.max(1e-4, polar(p, (thetaDeg * Math.PI) / 180))));

/** Colour temperature (Kelvin) → sRGB (Tanner Helland approximation), 1000–40000K. */
export function kelvinToRGB(kelvin: number): [number, number, number] {
  const t = Math.min(40000, Math.max(1000, kelvin)) / 100;
  const clamp = (v: number) => Math.round(Math.min(255, Math.max(0, v)));
  const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
  const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  return [clamp(r), clamp(g), clamp(b)];
}

/**
 * What the camera records when a light of `lightK` is shot with white balance `cameraK`:
 * per-channel gain normalised so the camera's own white maps to neutral.
 */
export function colourCast(lightK: number, cameraK: number): [number, number, number] {
  const l = kelvinToRGB(lightK);
  const c = kelvinToRGB(cameraK);
  const raw = l.map((v, i) => v / Math.max(1, c[i]));
  const max = Math.max(...raw);
  return raw.map((v) => Math.round((v / max) * 255)) as [number, number, number];
}

/** Lighting ratio key:fill → stops of contrast. 2:1 = 1 stop, 4:1 = 2 stops, 8:1 = 3 stops. */
export const ratioToStops = (ratio: number) => Math.log2(Math.max(1, ratio));
