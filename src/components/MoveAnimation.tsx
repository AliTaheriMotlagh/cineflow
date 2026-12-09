import { motion, type TargetAndTransition } from 'motion/react';
import type { MoveAnim } from '@/data/moves';

const loop = { duration: 2.6, repeat: Infinity, repeatType: 'mirror' as const, ease: 'easeInOut' as const };

/** Tiny looping illustration: a scene (house, tree, person) seen through a moving camera frame. */
export function MoveAnimation({ kind, className }: { kind: MoveAnim; className?: string }) {
  const scene: Record<MoveAnim, TargetAndTransition> = {
    static: {},
    pan: { x: [-30, 30] },
    tilt: { y: [-22, 22] },
    dolly: { scale: [1, 1.7] },
    truck: { x: [-40, 40] },
    crane: { y: [30, -20], scale: [1.1, 0.9] },
    handheld: { x: [0, 2, -2, 1, -1, 0], y: [0, -1, 2, -2, 1, 0], rotate: [0, 0.6, -0.6, 0.3, 0] },
    zoom: { scale: [1, 2.1] },
    orbit: { rotateY: [-35, 35] },
    drone: { y: [20, -25], scale: [1.2, 0.75] },
  };
  const t = kind === 'handheld' ? { duration: 0.9, repeat: Infinity, ease: 'linear' as const } : loop;
  return (
    <div className={`relative overflow-hidden rounded-xl bg-gradient-to-b from-[#1b2333] to-[#2b2216] ${className ?? 'aspect-video'}`} style={{ perspective: 400 }}>
      <motion.svg viewBox="-80 -45 160 90" className="absolute inset-0 w-full h-full" animate={scene[kind]} transition={t}>
        <rect x="-200" y="15" width="400" height="60" fill="#3b2f1c" />
        <circle cx="-48" cy="-22" r="8" fill="#f5b942" opacity="0.8" />
        <polygon points="25,-5 45,-22 65,-5" fill="#ef6461" />
        <rect x="28" y="-5" width="34" height="22" fill="#9b8afb" opacity="0.8" />
        <rect x="-60" y="-2" width="4" height="18" fill="#6b4f2a" />
        <circle cx="-58" cy="-8" r="10" fill="#4fd1a5" opacity="0.8" />
        <circle cx="0" cy="-4" r="5" fill="#ececf1" />
        <rect x="-4" y="1" width="8" height="14" rx="3" fill="#ececf1" />
      </motion.svg>
      <div className="absolute inset-2 border-2 border-white/60 rounded-md pointer-events-none" />
      <div className="absolute top-3 start-3 size-1.5 rounded-full bg-ember animate-pulse" />
    </div>
  );
}
