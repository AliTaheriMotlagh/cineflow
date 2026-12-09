import type { Budget, FilmFormat } from '@/domain/budget';
import type { RegionId } from '@/domain/regions';
import type { Checks } from '@/domain/progress';
import type { ShootDay } from '@/domain/schedule';
import type { Audition, CastingRole, Talent } from '@/domain/casting';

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
}

export type Lang = 'en' | 'fa';
