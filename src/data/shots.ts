import { b, type L } from './types';
import type { Shot } from '@/store/types';

/** Shot sizes with how much of a standing person is visible (for the visual guide). */
export const SHOT_SIZES: { id: Shot['size']; label: L; show: number }[] = [
  { id: 'EWS', label: b('Extreme wide', 'نمای خیلی باز'), show: 0.18 },
  { id: 'WS', label: b('Wide', 'نمای باز'), show: 0.45 },
  { id: 'MS', label: b('Medium', 'نمای متوسط'), show: 1.1 },
  { id: 'MCU', label: b('Medium close-up', 'نمای متوسط نزدیک'), show: 1.9 },
  { id: 'CU', label: b('Close-up', 'نمای نزدیک'), show: 3.2 },
  { id: 'ECU', label: b('Extreme close-up', 'نمای خیلی نزدیک'), show: 6 },
  { id: 'OTS', label: b('Over the shoulder', 'از روی شانه'), show: 1.4 },
  { id: 'POV', label: b('Point of view', 'نقطه دید'), show: 0.8 },
  { id: 'INSERT', label: b('Insert', 'اینسرت'), show: 5 },
];

export const MOVES: { id: Shot['movement']; label: L }[] = [
  { id: 'Static', label: b('Static', 'ثابت') },
  { id: 'Pan', label: b('Pan', 'پن') },
  { id: 'Tilt', label: b('Tilt', 'تیلت') },
  { id: 'Dolly', label: b('Dolly', 'دالی') },
  { id: 'Handheld', label: b('Handheld', 'روی دست') },
  { id: 'Gimbal', label: b('Gimbal', 'گیمبال') },
  { id: 'Crane', label: b('Crane', 'کرین') },
  { id: 'Drone', label: b('Drone', 'پهپاد') },
  { id: 'Zoom', label: b('Zoom', 'زوم') },
];

export const ANGLES: L[] = [
  b('Eye level', 'هم‌سطح چشم'),
  b('High angle', 'از بالا'),
  b('Low angle', 'از پایین'),
  b("Bird's eye", 'عمود از بالا'),
  b('Dutch', 'مایل (داچ)'),
  b('Over the shoulder', 'از روی شانه'),
];

export const sizeLabel = (id: string, lang: 'en' | 'fa') => SHOT_SIZES.find((s) => s.id === id)?.label[lang] ?? id;
export const moveLabel = (id: string, lang: 'en' | 'fa') => MOVES.find((s) => s.id === id)?.label[lang] ?? id;
