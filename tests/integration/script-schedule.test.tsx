import { describe, it, expect, beforeEach } from 'vitest';
import { screen, within } from '@testing-library/react';
import { active, renderApp, resetStores, seedProject } from './helpers';

beforeEach(resetStores);

describe('Script → breakdown → schedule → call sheet', () => {
  it('breaks down the sample script', async () => {
    seedProject();
    const { user } = renderApp('/script');
    await user.click(screen.getByRole('button', { name: 'Load sample' }));
    await user.click(screen.getByRole('tab', { name: 'Breakdown' }));
    expect(screen.getByTestId('scene-count')).toHaveTextContent('5');
    expect(screen.getAllByText('ROOFTOP').length).toBeGreaterThan(0);
  });

  it('adds shots to a scene', async () => {
    seedProject();
    const { user } = renderApp('/script');
    await user.click(screen.getByRole('button', { name: 'Load sample' }));
    await user.click(screen.getByRole('tab', { name: 'Shot list' }));
    await user.click(screen.getByRole('button', { name: 'Add shot' }));
    await user.selectOptions(screen.getByLabelText('size'), 'CU');
    expect(active().shots[0]).toMatchObject({ scene: 1, size: 'CU' });
  });

  it('auto-schedules and opens a call sheet', async () => {
    seedProject();
    const { user } = renderApp('/script');
    await user.click(screen.getByRole('button', { name: 'Load sample' }));
    await user.click(screen.getAllByRole('link', { name: /^schedule$/i })[0]);
    await user.click(screen.getByRole('button', { name: /auto-schedule/i }));
    const days = active().schedule;
    expect(days.length).toBeGreaterThan(0);
    expect(days.flatMap((d) => d.sceneNumbers).sort()).toEqual([1, 2, 3, 4, 5]);
    await user.click(screen.getAllByRole('button', { name: /call sheet/i })[0]);
    const sheet = screen.getByTestId('call-sheet');
    expect(within(sheet).getByText('The Last Reel')).toBeInTheDocument();
  });

  it('prompts for a script before scheduling', () => {
    seedProject();
    renderApp('/schedule');
    expect(screen.getByText(/add a script/i)).toBeInTheDocument();
  });
});
