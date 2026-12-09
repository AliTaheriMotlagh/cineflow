import type { Budget, FilmFormat } from '@/domain/budget';
import type { RegionId } from '@/domain/regions';
import type { Checks } from '@/domain/progress';
import type { ShootDay } from '@/domain/schedule';
import type { Audition, CastingRole, Talent } from '@/domain/casting';
import type { Clip, Subtitle } from '@/domain/edit';

export interface Task {
  id: string;
  title: string;
  phaseId: string;
  due?: string;
  owner?: string;
  done: boolean;
}

export interface Shot {
  id: string;
  scene: number;
  size: 'EWS' | 'WS' | 'MS' | 'MCU' | 'CU' | 'ECU' | 'OTS' | 'POV' | 'INSERT';
  angle: string;
  movement: 'Static' | 'Pan' | 'Tilt' | 'Dolly' | 'Handheld' | 'Gimbal' | 'Crane' | 'Drone' | 'Zoom';
  lens: string;
  description: string;
  done: boolean;
  /** Découpage extras */
  duration?: number; // seconds
  dialogue?: string;
  sound?: string;
  notes?: string;
}

export type ShotSize = Shot['size'];

/** Storyboard frame; the drawing/photo lives in IndexedDB under `imageKey`. */
export interface Frame {
  id: string;
  scene: number;
  shotId?: string;
  imageKey?: string;
  size: Shot['size'];
  movement: Shot['movement'];
  action: string;
  dialogue: string;
  duration: number; // seconds, used by the animatic
  locationId?: string;
}

export interface MoodItem {
  id: string;
  kind: 'image' | 'color' | 'note';
  imageKey?: string;
  color?: string;
  text?: string;
  palette?: string[];
  tag?: string;
}

export type DiagramKind = 'camera' | 'actor' | 'light' | 'prop' | 'wall';
export interface DiagramItem {
  id: string;
  kind: DiagramKind;
  x: number; // 0–100 (% of the plan)
  y: number;
  rot: number; // degrees
  label: string;
  /** Optional movement arrow end-point (camera/actor moves). */
  toX?: number;
  toY?: number;
}
export interface Diagram {
  id: string;
  scene: number;
  items: DiagramItem[];
}

export interface LocationSpot {
  id: string;
  name: string;
  lat: number;
  lng: number;
  address: string;
  notes: string;
  permit: 'none' | 'pending' | 'approved';
  contact: string;
  photoKeys: string[];
  /** Script location names (scene headings) shot here. */
  scriptNames: string[];
}

export interface CostumeEntry {
  id: string;
  character: string;
  scene: number;
  description: string;
  colors: string[];
  status: 'idea' | 'sourced' | 'fitted' | 'ready';
}

export interface SetEntry {
  id: string;
  name: string; // set or location
  notes: string;
  palette: string[];
  items: { id: string; name: string; done: boolean }[];
}

export interface SceneNote {
  id: string;
  scene: number;
  intent: string;
  emotion: string;
  keyImage: string;
  sound: string;
}

export interface CrewMember {
  id: string;
  name: string;
  role: string;
  phone: string;
  email: string;
  rate?: number;
}

export interface Project {
  id: string;
  title: string;
  logline: string;
  genre: string;
  format: FilmFormat;
  regionId: RegionId;
  startDate: string;
  shootDays: number;
  createdAt: number;
  checks: Checks;
  notes: Record<string, string>;
  budget: Budget;
  script: string;
  schedule: ShootDay[];
  tasks: Task[];
  shots: Shot[];
  talents: Talent[];
  roles: CastingRole[];
  auditions: Audition[];
  crew: CrewMember[];
  storyboard: Frame[];
  moodboard: MoodItem[];
  diagrams: Diagram[];
  clips: Clip[];
  sequence: string[];
  subtitles: Subtitle[];
  locations: LocationSpot[];
  costumes: CostumeEntry[];
  sets: SetEntry[];
  sceneNotes: SceneNote[];
}

export type Lang = 'en' | 'fa';
