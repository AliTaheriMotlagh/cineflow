import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '@/App';
import { useProjects, type NewProjectInput } from '@/store/projects';
import { useSettings } from '@/store/settings';
import { useUI } from '@/store/ui';

export function resetStores() {
  useProjects.setState({ projects: [], activeId: null });
  useSettings.getState().reset();
  useUI.setState({ aiOpen: false, aiSection: 'general', aiSeed: '', wizardOpen: false, navOpen: false });
  document.documentElement.dir = 'ltr';
}

/** Renders the real app; waits for the lazily-loaded route to finish loading. */
export async function renderApp(path = '/') {
  const user = userEvent.setup();
  const utils = render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
  await waitFor(() => expect(document.querySelector('[aria-busy="true"]')).toBeNull(), { timeout: 4000 });
  await screen.findAllByRole('heading', { level: 1 }, { timeout: 4000 });
  return { user, ...utils };
}

/** Lazy pages render after navigation; wait for the new route to settle. */
export async function settle() {
  await waitFor(() => expect(document.querySelector('[aria-busy="true"]')).toBeNull(), { timeout: 4000 });
}

export function seedProject(over: Partial<NewProjectInput> = {}) {
  return useProjects.getState().create({ title: 'The Last Reel', format: 'short', regionId: 'usa', shootDays: 3, crewSize: 'small', startDate: '2026-06-01', ...over });
}

export const active = () => {
  const s = useProjects.getState();
  return s.projects.find((p) => p.id === s.activeId)!;
};
