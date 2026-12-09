/** Bilingual text. Persian (fa) is shown right-to-left. */
export interface L {
  en: string;
  fa: string;
}
export const b = (en: string, fa: string): L => ({ en, fa });

export interface Step {
  id: string;
  title: L;
  summary: L;
  why: string;
  how: string[];
  checklist: L[];
  roles: string[];
  tools: string[];
  tips: string[];
  deliverables: string[];
  duration: string;
  iran?: string;
  /** In-app workspace that helps with this step. */
  link?: { to: string; label: L };
}

export interface Phase {
  id: 'development' | 'preproduction' | 'production' | 'postproduction' | 'distribution';
  title: L;
  tagline: L;
  color: string;
  steps: Step[];
}

export interface Role {
  id: string;
  title: L;
  dept: L;
  icon: string;
  summary: string;
  responsibilities: string[];
  skills: string[];
  tools: string[];
  career: string;
  phases: Phase['id'][];
  exercise: string;
}

export type Pricing = 'free' | 'open-source' | 'freemium' | 'paid';
export interface Tool {
  id: string;
  name: string;
  category: ToolCategory;
  pricing: Pricing;
  platforms: string;
  desc: string;
  url: string;
  /** true = free/open/offline tools that work without international payment (relevant for Iran). */
  iranFriendly?: boolean;
  ai?: boolean;
}
export type ToolCategory =
  | 'writing' | 'planning' | 'previs' | 'camera' | 'lighting' | 'sound' | 'editing' | 'color' | 'vfx' | 'music' | 'ai' | 'collab' | 'distribution' | 'gear';

export interface Resource {
  title: string;
  kind: 'book' | 'course' | 'channel' | 'website' | 'festival' | 'school' | 'community' | 'funding' | 'casting';
  by?: string;
  desc: string;
  url?: string;
  region: 'iran' | 'global';
  free?: boolean;
}
