import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_RATES, normalizeRates, type CurrencyCode, type Rates } from '@/domain/currency';
import { DEFAULT_AI, type AISettings } from '@/domain/ai/client';
import type { Lang } from './types';

interface SettingsState {
  lang: Lang;
  rates: Rates;
  ai: AISettings;
  learnedRoles: string[];
  quizScores: Record<string, number>;
  tokensUsed: number;
  /** Last successful live-rate update (tgju.org). */
  ratesInfo: { source: 'default' | 'tgju' | 'manual'; jdate?: string; fetchedAt?: number };
  autoRates: boolean;
  setRates: (rates: Rates, info: SettingsState['ratesInfo']) => void;
  setAutoRates: (v: boolean) => void;
  setLang: (l: Lang) => void;
  setRate: (c: CurrencyCode, v: number) => void;
  setAI: (patch: Partial<AISettings>) => void;
  toggleLearned: (roleId: string) => void;
  setQuizScore: (phaseId: string, pct: number) => void;
  addTokens: (n: number) => void;
  reset: () => void;
}

const initial = {
  lang: 'en' as Lang,
  rates: DEFAULT_RATES,
  ai: DEFAULT_AI as AISettings,
  ratesInfo: { source: 'default' } as SettingsState['ratesInfo'],
  autoRates: true,
  learnedRoles: [] as string[],
  quizScores: {} as Record<string, number>,
  tokensUsed: 0,
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...initial,
      setLang: (lang) => set({ lang }),
      setRate: (c, v) =>
        set((s) => {
          const next = { ...s.rates, [c]: v };
          return { rates: c === 'IRR' || c === 'IRT' ? normalizeRates(next, c) : next, ratesInfo: { source: 'manual' } };
        }),
      setRates: (rates, ratesInfo) => set({ rates, ratesInfo }),
      setAutoRates: (autoRates) => set({ autoRates }),
      setAI: (patch) => set((s) => ({ ai: { ...s.ai, ...patch } })),
      toggleLearned: (id) => set((s) => ({ learnedRoles: s.learnedRoles.includes(id) ? s.learnedRoles.filter((x) => x !== id) : [...s.learnedRoles, id] })),
      setQuizScore: (phaseId, pct) => set((s) => ({ quizScores: { ...s.quizScores, [phaseId]: Math.max(pct, s.quizScores[phaseId] ?? 0) } })),
      addTokens: (n) => set((s) => ({ tokensUsed: s.tokensUsed + n })),
      reset: () => set(initial),
    }),
    {
      name: 'cineflow-settings',
      version: 2,
      // v1 had no provider/OpenRouter fields and no live-rate metadata
      migrate: (state, version) => {
        const st = (state ?? {}) as Partial<SettingsState>;
        if (version < 2) return { ...initial, ...st, ai: { ...DEFAULT_AI, ...(st.ai ?? {}) }, ratesInfo: { source: 'default' }, autoRates: true } as SettingsState;
        return st as SettingsState;
      },
    },
  ),
);
