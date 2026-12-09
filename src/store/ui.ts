import { create } from 'zustand';
import type { AISection } from '@/domain/ai/prompts';

interface UIState {
  aiOpen: boolean;
  aiSection: AISection;
  aiSeed: string;
  wizardOpen: boolean;
  navOpen: boolean;
  openAI: (section: AISection, seed?: string) => void;
  closeAI: () => void;
  setWizard: (open: boolean) => void;
  setNav: (open: boolean) => void;
}

export const useUI = create<UIState>((set) => ({
  aiOpen: false,
  aiSection: 'general',
  aiSeed: '',
  wizardOpen: false,
  navOpen: false,
  openAI: (aiSection, aiSeed = '') => set({ aiOpen: true, aiSection, aiSeed }),
  closeAI: () => set({ aiOpen: false, aiSeed: '' }),
  setWizard: (wizardOpen) => set({ wizardOpen }),
  setNav: (navOpen) => set({ navOpen }),
}));
