import {
  AudioLines, Bot, Briefcase, Brush, Calculator, CalendarRange, Camera, Clapperboard, ClipboardList, Drama, Focus, Frame, Globe, HardDrive,
  Lightbulb, MapPin, Mic, Music, Package, Palette, PenLine, Scissors, Send, Shirt, Sparkles, SunMedium, Timer, Users, Video, Waves, Wrench,
  type LucideIcon,
} from 'lucide-react';

/** Explicit map keeps the bundle small (no import of the whole icon set). */
const MAP: Record<string, LucideIcon> = {
  AudioLines, Bot, Briefcase, Brush, Calculator, CalendarRange, Camera, Clapperboard, ClipboardList, Drama, Focus, Frame, Globe, HardDrive,
  Lightbulb, MapPin, Mic, Music, Package, Palette, PenLine, Scissors, Send, Shirt, Sparkles, SunMedium, Timer, Users, Video, Waves, Wrench,
};

export function Icon({ name, size = 18, className }: { name: string; size?: number; className?: string }) {
  const C = MAP[name] ?? Sparkles;
  return <C size={size} className={className} />;
}
