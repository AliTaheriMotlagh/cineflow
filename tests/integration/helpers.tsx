import { render } from '@testing-library/react';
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

export function renderApp(path = '/') {
  const user = userEvent.setup();
  const utils = render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
  return { user, ...utils };
}

export function seedProject(over: Partial<NewProjectInput> = {}) {
  return useProjects.getState().create({ title: 'The Last Reel', format: 'short', regionId: 'usa', shootDays: 3, crewSize: 'small', startDate: '2026-06-01', ...over });
}

export const active = () => {
  const s = useProjects.getState();
  return s.projects.find((p) => p.id === s.activeId)!;
};
