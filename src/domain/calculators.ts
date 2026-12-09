/** Film-set calculators. All pure functions; units are stated in names. */

/** Depth of field (thin-lens). Returns metres; far = Infinity beyond hyperfocal. */
export function depthOfField({ focalMm, aperture, distanceM, cocMm = 0.025 }: { focalMm: number; aperture: number; distanceM: number; cocMm?: number }) {
  const f = focalMm;
  const s = distanceM * 1000;
  const H = (f * f) / (aperture * cocMm) + f;
  const near = (s * (H - f)) / (H + s - 2 * f);
  const far = s >= H ? Infinity : (s * (H - f)) / (H - s);
  return { hyperfocalM: H / 1000, nearM: near / 1000, farM: far / 1000, totalM: far === Infinity ? Infinity : (far - near) / 1000 };
}

/** Storage needed: bitrate (Mbit/s) × minutes × cameras → gigabytes (decimal GB). */
export const storageGB = ({ bitrateMbps, minutes, cameras = 1 }: { bitrateMbps: number; minutes: number; cameras?: number }) =>
  (bitrateMbps * 60 * minutes * cameras) / 8 / 1000;

export const CODECS: { name: string; mbps: number }[] = [
  { name: 'H.264 4K (phone/mirrorless)', mbps: 100 },
  { name: 'H.265 4K 10-bit', mbps: 150 },
  { name: 'ProRes 422 HQ 4K 24p', mbps: 707 },
  { name: 'ProRes 422 HQ 1080p 24p', mbps: 176 },
  { name: 'Blackmagic RAW 6K 5:1', mbps: 1040 },
  { name: 'ARRIRAW 4.6K 24p', mbps: 2400 },
];

/** 1 / (fps × 360 / angle) seconds — 180° at 24fps = 1/48. */
export const shutterSpeed = (fps: number, angle = 180) => 1 / ((fps * 360) / angle);

const p2 = (n: number) => String(Math.floor(n)).padStart(2, '0');

export function framesToTimecode(frames: number, fps: number): string {
  const f = Math.max(0, Math.round(frames));
  const r = Math.round(fps);
  return `${p2(f / (r * 3600))}:${p2((f / (r * 60)) % 60)}:${p2((f / r) % 60)}:${p2(f % r)}`;
}

export function timecodeToFrames(tc: string, fps: number): number {
  const m = /^(\d{1,2}):(\d{2}):(\d{2})[:;](\d{2})$/.exec(tc.trim());
  if (!m) return NaN;
  const r = Math.round(fps);
  const [h, mi, s, f] = m.slice(1).map(Number);
  if (mi > 59 || s > 59 || f >= r) return NaN;
  return ((h * 60 + mi) * 60 + s) * r + f;
}

/** Letterbox bars (px each, top/bottom) to show `target` ratio inside a W×H frame; pillarbox if narrower. */
export function letterbox(width: number, height: number, target: number) {
  const current = width / height;
  if (target >= current) {
    const h = width / target;
    return { kind: 'letterbox' as const, bar: Math.round((height - h) / 2), activeW: width, activeH: Math.round(h) };
  }
  const w = height * target;
  return { kind: 'pillarbox' as const, bar: Math.round((width - w) / 2), activeW: Math.round(w), activeH: height };
}

/**
 * Sunrise / sunset (NOAA simplified, ±2 min). Returns local clock minutes after midnight
 * for the given UTC offset (hours), plus golden-hour windows.
 */
export function sunTimes(dateISO: string, lat: number, lon: number, tzHours: number) {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dayOfYear = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 86_400_000);
  const rad = Math.PI / 180;
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);
  const eqTime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma) - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma) - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
  const cosH = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl);
  if (cosH > 1 || cosH < -1) return null; // polar day/night
  const ha = Math.acos(cosH) / rad;
  const noon = 720 - 4 * lon - eqTime + tzHours * 60;
  const sunrise = noon - 4 * ha;
  const sunset = noon + 4 * ha;
  return { sunrise, sunset, noon, goldenMorningEnd: sunrise + 60, goldenEveningStart: sunset - 60, dayLengthMin: sunset - sunrise };
}

export const minutesToClock = (min: number) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${p2(m / 60)}:${p2(m % 60)}`;
};

export const CITIES: { name: string; fa: string; lat: number; lon: number; tz: number }[] = [
  { name: 'Tehran', fa: 'تهران', lat: 35.69, lon: 51.39, tz: 3.5 },
  { name: 'Isfahan', fa: 'اصفهان', lat: 32.65, lon: 51.67, tz: 3.5 },
  { name: 'Shiraz', fa: 'شیراز', lat: 29.59, lon: 52.58, tz: 3.5 },
  { name: 'Mashhad', fa: 'مشهد', lat: 36.3, lon: 59.6, tz: 3.5 },
  { name: 'Tabriz', fa: 'تبریز', lat: 38.08, lon: 46.29, tz: 3.5 },
  { name: 'Rasht', fa: 'رشت', lat: 37.28, lon: 49.58, tz: 3.5 },
  { name: 'Kish', fa: 'کیش', lat: 26.53, lon: 53.98, tz: 3.5 },
  { name: 'Istanbul', fa: 'استانبول', lat: 41.01, lon: 28.98, tz: 3 },
  { name: 'Dubai', fa: 'دبی', lat: 25.2, lon: 55.27, tz: 4 },
  { name: 'London', fa: 'لندن', lat: 51.51, lon: -0.13, tz: 0 },
  { name: 'Paris', fa: 'پاریس', lat: 48.86, lon: 2.35, tz: 1 },
  { name: 'Los Angeles', fa: 'لس‌آنجلس', lat: 34.05, lon: -118.24, tz: -8 },
  { name: 'New York', fa: 'نیویورک', lat: 40.71, lon: -74.01, tz: -5 },
  { name: 'Mumbai', fa: 'بمبئی', lat: 19.08, lon: 72.88, tz: 5.5 },
];
