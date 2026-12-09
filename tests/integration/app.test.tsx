import { describe, it, expect, beforeEach } from 'vitest';
import { screen, within } from '@testing-library/react';
import { renderApp, resetStores, seedProject } from './helpers';

beforeEach(resetStores);

describe('App shell', () => {
  it('shows the landing hero when there is no project', async () => {
    await renderApp('/');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Make your film.');
    expect(screen.getAllByRole('button', { name: /start a project/i }).length).toBeGreaterThan(0);
  });

  it.each([
    ['/pipeline', /the filmmaking pipeline/i],
    ['/academy', /film academy/i],
    ['/tools', /tools & gear/i],
    ['/resources', /learn, fund & festivals/i],
    ['/ai', /ai studio/i],
    ['/settings', /settings/i],
    ['/budget', /budget planner/i],
    ['/schedule', /schedule/i],
    ['/script', /script & shot list/i],
    ['/casting', /casting & crew/i],
    ['/decoupage', /découpage/i],
    ['/storyboard', /storyboard/i],
    ['/moodboard', /moodboard/i],
    ['/edit', /editing room/i],
    ['/calculators', /film calculators/i],
    ['/gear', /gear lab/i],
    ['/locations', /locations/i],
    ['/desks', /department desks/i],
    ['/desks/costume', /costume designer/i],
  ])('renders %s', async (path, title) => {
    seedProject();
    await renderApp(path);
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
  });

  it('asks to create a project on project pages when none exists', async () => {
    await renderApp('/budget');
    expect(within(screen.getByRole('main')).getByText('No project yet')).toBeInTheDocument();
  });

  it('switches to Persian with right-to-left layout and Jalali-ready UI', async () => {
    const { user } = await renderApp('/pipeline');
    await user.click(screen.getAllByRole('button', { name: /toggle language/i })[0]);
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('fa');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('مسیر ساخت فیلم');
    const nav = screen.getAllByRole('navigation', { name: 'Main' })[0];
    expect(within(nav).getByText('بودجه')).toBeInTheDocument();
  });

  it('filters tools to Iran-friendly options', async () => {
    const { user } = await renderApp('/tools');
    const before = Number(screen.getByTestId('tool-count').dataset.count);
    await user.click(screen.getByRole('switch', { name: /iran-friendly only/i }));
    const after = Number(screen.getByTestId('tool-count').dataset.count);
    expect(after).toBeLessThan(before);
    expect(screen.getByText('DaVinci Resolve')).toBeInTheDocument();
    expect(screen.queryByText('Avid Media Composer')).not.toBeInTheDocument();
  });

  it('opens an academy role and marks it learned', async () => {
    const { user } = await renderApp('/academy/editor');
    expect(screen.getByRole('heading', { level: 1, name: 'Film Editor' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /mark as learned/i }));
    expect(screen.getByRole('button', { name: /learned/i })).toBeInTheDocument();
  });
});

describe('Regression: effect cleanups', () => {
  it('navigating between pages survives browsers whose scrollTo returns a Promise', async () => {
    const orig = window.scrollTo;
    window.scrollTo = (() => Promise.resolve()) as unknown as typeof window.scrollTo;
    try {
      const { user } = await renderApp('/academy');
      await user.click(screen.getByRole('link', { name: /director of photography/i }));
      expect(await screen.findByRole('heading', { level: 1, name: 'Director of Photography' })).toBeInTheDocument();
      await user.click(screen.getAllByRole('link', { name: /tools & gear/i })[0]);
      expect(await screen.findByRole('heading', { level: 1, name: /tools & gear/i })).toBeInTheDocument();
    } finally {
      window.scrollTo = orig;
    }
  });
});
