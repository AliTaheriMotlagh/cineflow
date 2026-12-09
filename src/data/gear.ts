import { b, type L } from './types';
import type { Pattern } from '@/domain/optics';

export interface CameraSpec {
  id: string;
  name: string;
  sensor: { name: string; w: number; h: number };
  maxRes: string;
  dr: number; // stops
  lowLight: number; // 1–5
  weightKg: number;
  tier: 1 | 2 | 3 | 4 | 5; // price tier
  dayRateUSD: number; // indicative rental
  codecs: string;
  bestFor: L;
}

export const CAMERAS: CameraSpec[] = [
  { id: 'iphone', name: 'Smartphone (iPhone / Pixel)', sensor: { name: '1/1.3"', w: 9.8, h: 7.3 }, maxRes: '4K', dr: 11, lowLight: 2, weightKg: 0.2, tier: 1, dayRateUSD: 0, codecs: 'HEVC, ProRes Log', bestFor: b('First films, documentaries, social, run-and-gun', 'فیلم اول، مستند، شبکه‌های اجتماعی، کار سریع') },
  { id: 'bmpcc6k', name: 'Blackmagic Pocket 6K G2', sensor: { name: 'Super 35', w: 23.1, h: 12.9 }, maxRes: '6K', dr: 13, lowLight: 3, weightKg: 1.2, tier: 2, dayRateUSD: 120, codecs: 'Blackmagic RAW, ProRes', bestFor: b('Indie drama on a budget, strong colour grading', 'درام مستقل کم‌هزینه، اصلاح رنگ قوی') },
  { id: 'fx30', name: 'Sony FX30', sensor: { name: 'APS-C', w: 23.3, h: 15.5 }, maxRes: '4K', dr: 14, lowLight: 3, weightKg: 0.65, tier: 2, dayRateUSD: 110, codecs: 'XAVC S-I 10-bit, S-Log3', bestFor: b('Compact cinema body, gimbal and docs', 'بدنه سینمایی جمع‌وجور، گیمبال و مستند') },
  { id: 'fx3', name: 'Sony FX3', sensor: { name: 'Full frame', w: 35.6, h: 23.8 }, maxRes: '4K', dr: 15, lowLight: 5, weightKg: 0.72, tier: 3, dayRateUSD: 200, codecs: 'XAVC S-I, RAW out', bestFor: b('Night exteriors, available light, small crews', 'شب خارجی، نور موجود، گروه کوچک') },
  { id: 'c70', name: 'Canon EOS C70', sensor: { name: 'Super 35 DGO', w: 26.2, h: 13.8 }, maxRes: '4K', dr: 16, lowLight: 4, weightKg: 1.2, tier: 3, dayRateUSD: 250, codecs: 'Cinema RAW Light, XF-AVC', bestFor: b('Natural skin tones, built-in NDs, docs & drama', 'رنگ پوست طبیعی، ND داخلی، مستند و درام') },
  { id: 'komodo', name: 'RED Komodo-X 6K', sensor: { name: 'Super 35', w: 27.03, h: 14.26 }, maxRes: '6K', dr: 16.5, lowLight: 3, weightKg: 1.3, tier: 4, dayRateUSD: 350, codecs: 'REDCODE RAW', bestFor: b('Action, global shutter, commercials', 'اکشن، شاتر سراسری، تبلیغات') },
  { id: 'fx9', name: 'Sony FX9 / Venice 2', sensor: { name: 'Full frame', w: 35.7, h: 18.8 }, maxRes: '6K–8K', dr: 16, lowLight: 5, weightKg: 4, tier: 4, dayRateUSD: 600, codecs: 'X-OCN, XAVC', bestFor: b('Series and features with full crew', 'سریال و فیلم بلند با گروه کامل') },
  { id: 'alexa35', name: 'ARRI Alexa 35', sensor: { name: 'Super 35 4.6K', w: 27.99, h: 19.22 }, maxRes: '4.6K', dr: 17, lowLight: 4, weightKg: 2.9, tier: 5, dayRateUSD: 1500, codecs: 'ARRIRAW, ProRes', bestFor: b('High-end features: the film look standard', 'فیلم بلند رده بالا: استاندارد لوک سینمایی') },
];

export const PRIMES = [14, 18, 24, 28, 35, 50, 85, 100, 135];

export interface MicSpec { id: string; pattern: Pattern; name: L; examples: string; use: L }
export const MICS: MicSpec[] = [
  { id: 'shotgun', pattern: 'shotgun', name: b('Shotgun (lobar)', 'شاتگان'), examples: 'Rode NTG5, Sennheiser MKH 416', use: b('Exterior dialogue on a boom — rejects side noise.', 'دیالوگ در فضای باز با بوم — نویز کناری را رد می‌کند.') },
  { id: 'hyper', pattern: 'hypercardioid', name: b('Hypercardioid', 'هایپرکاردیوئید'), examples: 'Schoeps CMC641, Audio-Technica AT4053b', use: b('Interior dialogue: natural, less boomy in small rooms.', 'دیالوگ داخلی: طبیعی و کم‌پژواک در اتاق‌های کوچک.') },
  { id: 'super', pattern: 'supercardioid', name: b('Supercardioid', 'سوپرکاردیوئید'), examples: 'Rode NTG3, Deity S-Mic 2', use: b('All-round boom mic for mixed locations.', 'میکروفن بوم همه‌کاره برای لوکیشن‌های مختلف.') },
  { id: 'cardioid', pattern: 'cardioid', name: b('Cardioid', 'کاردیوئید'), examples: 'Shure SM58, Rode NT1', use: b('Voice-over, ADR, Foley recording.', 'صداگذاری، دوبله و ضبط فولی.') },
  { id: 'lav', pattern: 'omni', name: b('Omni lavalier', 'یقه‌ای همه‌جهته'), examples: 'Sanken COS-11D, Deity W.Lav', use: b('Hidden on actors in wide shots and noisy places.', 'پنهان روی بازیگر در نمای باز و جای پرسروصدا.') },
  { id: 'fig8', pattern: 'figure8', name: b('Figure-8 (Mid-Side)', 'هشتی (M/S)'), examples: 'Sennheiser MKH 30', use: b('Stereo ambiences and two-person interviews.', 'صدای محیط استریو و مصاحبه دونفره.') },
];

export interface LightSpec { id: string; name: string; type: L; output: number; cct: string; cri: number; tier: 1 | 2 | 3 | 4; dayRateUSD: number }
export const LIGHTS: LightSpec[] = [
  { id: 'amaran200', name: 'Amaran 200x / Godox SL200', type: b('LED COB', 'LED کاب'), output: 2, cct: '2700–6500K', cri: 95, tier: 1, dayRateUSD: 25 },
  { id: 'nanlite-tube', name: 'Nanlite PavoTube II', type: b('RGB tube', 'تیوب RGB'), output: 1, cct: '2700–7500K + RGB', cri: 96, tier: 2, dayRateUSD: 30 },
  { id: 'aputure600', name: 'Aputure LS 600d / Nanlite Forza 500', type: b('LED COB', 'LED کاب'), output: 4, cct: '5600K', cri: 96, tier: 2, dayRateUSD: 80 },
  { id: 'skypanel', name: 'ARRI SkyPanel S60-C', type: b('LED soft panel', 'پنل LED نرم'), output: 3, cct: '2800–10000K + RGB', cri: 95, tier: 3, dayRateUSD: 150 },
  { id: 'aputure1200', name: 'Aputure LS 1200d Pro', type: b('LED COB', 'LED کاب'), output: 5, cct: '5600K', cri: 96, tier: 3, dayRateUSD: 150 },
  { id: 'hmi', name: 'ARRI M18 HMI', type: b('HMI daylight', 'HMI نور روز'), output: 5, cct: '5600K', cri: 90, tier: 4, dayRateUSD: 250 },
];

export const LIGHT_PRESETS: { id: 'split' | 'rembrandt' | 'loop' | 'butterfly'; name: L; mood: L }[] = [
  { id: 'loop', name: b('Loop', 'لوپ'), mood: b('Flattering, natural — the everyday default.', 'زیبا و طبیعی — پیش‌فرض روزمره.') },
  { id: 'rembrandt', name: b('Rembrandt', 'رامبراند'), mood: b('Moody, painterly; a small triangle of light on the shadow cheek.', 'پرحس و نقاشانه؛ مثلث کوچک نور روی گونه سایه.') },
  { id: 'split', name: b('Split', 'نیمه‌تاریک'), mood: b('Conflict, duality, mystery.', 'کشمکش، دوگانگی، رمز و راز.') },
  { id: 'butterfly', name: b('Butterfly', 'پروانه‌ای'), mood: b('Glamour, beauty; light from above and front.', 'زیبایی و جلوه؛ نور از بالا و روبه‌رو.') },
];

export const SENSORS = [
  { id: 'ff', name: 'Full frame', fa: 'فول‌فریم', w: 36, h: 24, coc: 0.03 },
  { id: 's35', name: 'Super 35', fa: 'سوپر ۳۵', w: 24.9, h: 18.7, coc: 0.025 },
  { id: 'apsc', name: 'APS-C', fa: 'APS-C', w: 23.5, h: 15.6, coc: 0.02 },
  { id: 'm43', name: 'Micro 4/3', fa: 'میکرو چهارسوم', w: 17.3, h: 13, coc: 0.015 },
  { id: 'phone', name: 'Phone (1/1.3")', fa: 'موبایل', w: 9.8, h: 7.3, coc: 0.008 },
];
