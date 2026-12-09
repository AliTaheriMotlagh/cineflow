import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { estimateBudget, type BudgetLine, type CrewSize, type FilmFormat, type Budget } from '@/domain/budget';
import { REGIONS, type RegionId } from '@/domain/regions';
import { checkKey } from '@/domain/progress';
import { toISO, type ShootDay } from '@/domain/schedule';
import { nextStage, type Audition, type AuditionStage, type CastingRole, type Talent } from '@/domain/casting';
import { uid } from '@/domain/id';
import { useSettings } from './settings';
import type { CrewMember, Project, Shot, Task } from './types';

export interface NewProjectInput {
  title: string;
  logline?: string;
  genre?: string;
  format: FilmFormat;
  regionId: RegionId;
  startDate?: string;
  shootDays: number;
  crewSize: CrewSize;
}

export function createProject(input: NewProjectInput): Project {
  const region = REGIONS[input.regionId];
  return {
    id: uid('p'),
    title: input.title.trim() || 'Untitled',
    logline: input.logline ?? '',
    genre: input.genre ?? '',
    format: input.format,
    regionId: input.regionId,
    startDate: input.startDate ?? toISO(new Date()),
    shootDays: input.shootDays,
    createdAt: Date.now(),
    checks: {},
    notes: {},
    budget: estimateBudget({ format: input.format, shootDays: input.shootDays, crewSize: input.crewSize, regionId: input.regionId, currency: region.currency, rates: useSettings.getState().rates, lang: useSettings.getState().lang }),
    script: '',
    schedule: [],
    tasks: [],
    shots: [],
    talents: [],
    roles: [],
    auditions: [],
    ...EMPTY_V2(),
    crew: [],
  };
}

/** Collections added in schema v2 (studio tools). */
const EMPTY_V2 = () => ({ storyboard: [], moodboard: [], diagrams: [], clips: [], sequence: [], subtitles: [], locations: [], costumes: [], sets: [], sceneNotes: [] });

/** Upgrades persisted state from older versions without losing data. */
export function migrateProjects(state: unknown, version: number): { projects: Project[]; activeId: string | null } {
  const st = (state ?? {}) as { projects?: Partial<Project>[]; activeId?: string | null };
  const projects = (st.projects ?? []).map((p) => (version < 2 ? ({ ...EMPTY_V2(), ...p } as Project) : (p as Project)));
  return { projects, activeId: st.activeId ?? projects[0]?.id ?? null };
}

type Coll = 'tasks' | 'shots' | 'talents' | 'roles' | 'auditions' | 'crew' | 'schedule' | 'storyboard' | 'moodboard' | 'diagrams' | 'clips' | 'subtitles' | 'locations' | 'costumes' | 'sets' | 'sceneNotes';
type ItemOf<K extends Coll> = Project[K][number];

interface ProjectsState {
  projects: Project[];
  activeId: string | null;
  create: (input: NewProjectInput) => string;
  remove: (id: string) => void;
  setActive: (id: string) => void;
  patch: (patch: Partial<Project>) => void;
  toggleCheck: (stepId: string, index: number) => void;
  setNote: (stepId: string, text: string) => void;
  setBudget: (b: Budget) => void;
  addLine: (line?: Partial<BudgetLine>) => void;
  updateLine: (id: string, patch: Partial<BudgetLine>) => void;
  removeLine: (id: string) => void;
  addItem: <K extends Coll>(coll: K, item: ItemOf<K>) => void;
  updateItem: <K extends Coll>(coll: K, id: string, patch: Partial<ItemOf<K>>) => void;
  removeItem: (coll: Coll, id: string) => void;
  advanceAudition: (id: string, to?: AuditionStage) => void;
  importAll: (data: { projects: Project[]; activeId: string | null }) => void;
  clear: () => void;
}

export const useProjects = create<ProjectsState>()(
  persist(
    (set) => {
      const upd = (fn: (p: Project) => Project) =>
        set((s) => ({ projects: s.projects.map((p) => (p.id === s.activeId ? fn(p) : p)) }));
      return {
        projects: [],
        activeId: null,
        create: (input) => {
          const p = createProject(input);
          set((s) => ({ projects: [...s.projects, p], activeId: p.id }));
          return p.id;
        },
        remove: (id) =>
          set((s) => {
            const projects = s.projects.filter((p) => p.id !== id);
            return { projects, activeId: s.activeId === id ? (projects[0]?.id ?? null) : s.activeId };
          }),
        setActive: (activeId) => set({ activeId }),
        patch: (patch) => upd((p) => ({ ...p, ...patch })),
        toggleCheck: (stepId, i) =>
          upd((p) => {
            const k = checkKey(stepId, i);
            const checks = { ...p.checks };
            if (checks[k]) delete checks[k];
            else checks[k] = true;
            return { ...p, checks };
          }),
        setNote: (stepId, text) => upd((p) => ({ ...p, notes: { ...p.notes, [stepId]: text } })),
        setBudget: (budget) => upd((p) => ({ ...p, budget })),
        addLine: (line) =>
          upd((p) => ({
            ...p,
            budget: { ...p.budget, lines: [...p.budget.lines, { id: uid('l'), section: 'production', category: 'Misc', description: 'New item', qty: 1, unit: 'flat', rate: 0, ...line }] },
          })),
        updateLine: (id, patch) => upd((p) => ({ ...p, budget: { ...p.budget, lines: p.budget.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)) } })),
        removeLine: (id) => upd((p) => ({ ...p, budget: { ...p.budget, lines: p.budget.lines.filter((l) => l.id !== id) } })),
        addItem: (coll, item) => upd((p) => ({ ...p, [coll]: [...(p[coll] as unknown[]), item] })),
        updateItem: (coll, id, patch) =>
          upd((p) => ({ ...p, [coll]: (p[coll] as { id: string }[]).map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
        removeItem: (coll, id) =>
          upd((p) => {
            const next = { ...p, [coll]: (p[coll] as { id: string }[]).filter((x) => x.id !== id) };
            // Removing a role or performer also removes their auditions
            if (coll === 'roles' || coll === 'talents') next.auditions = next.auditions.filter((a) => a.roleId !== id && a.talentId !== id);
            if (coll === 'clips') next.sequence = next.sequence.filter((x) => x !== id);
            return next;
          }),
        advanceAudition: (id, to) =>
          upd((p) => ({ ...p, auditions: p.auditions.map((a) => (a.id === id ? { ...a, stage: to ?? nextStage(a.stage) } : a)) })),
        importAll: (data) => {
          if (!Array.isArray(data.projects)) throw new Error('Invalid backup file');
          set(migrateProjects(data, 1));
        },
        clear: () => set({ projects: [], activeId: null }),
      };
    },
    { name: 'cineflow-projects', version: 2, migrate: (s, v) => migrateProjects(s, v) as unknown as ProjectsState },
  ),
);

export const useActiveProject = () => useProjects((s) => s.projects.find((p) => p.id === s.activeId));
export const getActiveProject = () => {
  const s = useProjects.getState();
  return s.projects.find((p) => p.id === s.activeId);
};

export type { Task, Shot, Talent, CastingRole, Audition, CrewMember, ShootDay };
