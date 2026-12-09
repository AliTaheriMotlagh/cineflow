import { b, type L } from './types';

export type MoveAnim = 'static' | 'pan' | 'tilt' | 'dolly' | 'truck' | 'crane' | 'handheld' | 'zoom' | 'orbit' | 'drone';

/** Camera-movement library: what it does and why you'd use it (bilingual). */
export const MOVE_LIBRARY: { id: MoveAnim; name: L; what: L; why: L }[] = [
  { id: 'static', name: b('Static / locked-off', 'ثابت'), what: b('Camera does not move.', 'دوربین حرکت نمی‌کند.'), why: b('Observation, stillness, lets performance and composition speak (Kiarostami, Ozu).', 'مشاهده، سکون؛ بازی و ترکیب‌بندی حرف می‌زنند (کیارستمی، ازو).') },
  { id: 'pan', name: b('Pan', 'پن'), what: b('Camera rotates left/right on a fixed point.', 'دوربین روی یک نقطه ثابت به چپ و راست می‌چرخد.'), why: b('Follow action, reveal space, connect two characters.', 'دنبال کردن کنش، آشکار کردن فضا، وصل کردن دو شخصیت.') },
  { id: 'tilt', name: b('Tilt', 'تیلت'), what: b('Camera rotates up/down.', 'دوربین بالا و پایین می‌چرخد.'), why: b('Reveal height or power; show a character from feet to face.', 'نشان دادن ارتفاع یا قدرت؛ معرفی شخصیت از پا تا صورت.') },
  { id: 'dolly', name: b('Dolly in / out', 'دالی (جلو / عقب)'), what: b('Camera physically moves toward or away from the subject.', 'دوربین به‌طور فیزیکی به سوژه نزدیک یا از آن دور می‌شود.'), why: b('Push in for realisation and intimacy; pull out for isolation or reveal.', 'جلو رفتن برای لحظه فهمیدن و صمیمیت؛ عقب رفتن برای تنهایی یا آشکارسازی.') },
  { id: 'truck', name: b('Truck / tracking', 'تراولینگ جانبی'), what: b('Camera moves sideways alongside the action.', 'دوربین به موازات کنش به پهلو حرکت می‌کند.'), why: b('Walk-and-talks, energy, parallax depth.', 'دیالوگ در حال راه رفتن، انرژی، عمق با پارالاکس.') },
  { id: 'crane', name: b('Crane / jib', 'کرین / جیب'), what: b('Camera rises or descends vertically.', 'دوربین عمودی بالا یا پایین می‌رود.'), why: b('Grand openings and endings, leaving a character behind.', 'آغاز و پایان باشکوه، تنها گذاشتن شخصیت.') },
  { id: 'handheld', name: b('Handheld', 'روی دست'), what: b('Operator holds the camera; natural shake.', 'اپراتور دوربین را در دست دارد؛ لرزش طبیعی.'), why: b('Urgency, documentary realism, inner turmoil.', 'فوریت، واقع‌گرایی مستند، آشوب درونی.') },
  { id: 'zoom', name: b('Zoom', 'زوم'), what: b('Focal length changes; camera stays put (no parallax).', 'فاصله کانونی تغییر می‌کند و دوربین جابه‌جا نمی‌شود (بدون پارالاکس).'), why: b('Sudden emphasis, observational or 70s style; crash zooms for comedy/shock.', 'تأکید ناگهانی، سبک مشاهده‌گر یا دهه هفتادی؛ زوم سریع برای کمدی یا شوک.') },
  { id: 'orbit', name: b('Arc / orbit', 'حرکت دورانی'), what: b('Camera circles around the subject.', 'دوربین دور سوژه می‌چرخد.'), why: b('Romance, triumph, disorientation; heightens a pivotal moment.', 'عاشقانه، پیروزی، سرگیجه؛ برجسته کردن لحظه‌ای مهم.') },
  { id: 'drone', name: b('Aerial / drone', 'هوایی / پهپاد'), what: b('High moving view from above.', 'نمای متحرک بلند از بالا.'), why: b('Scale, geography, fate looking down on characters.', 'مقیاس، جغرافیا، نگاه سرنوشت از بالا به شخصیت‌ها.') },
];
