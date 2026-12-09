import { describe, it, expect, beforeEach } from 'vitest';
import { screen, within } from '@testing-library/react';
import { active, renderApp, resetStores, seedProject } from './helpers';
import { useProjects } from '@/store/projects';
import { SAMPLE_SCRIPT } from '@/domain/screenplay';

beforeEach(resetStores);

describe('Script → breakdown → schedule → call sheet', () => {
  it('breaks down the sample script', async () => {
    seedProject();
    const { user } = await renderApp('/script');
    await user.click(screen.getByRole('button', { name: 'Load sample' }));
    await user.click(screen.getByRole('tab', { name: 'Breakdown' }));
    expect(screen.getByTestId('scene-count')).toHaveTextContent('5');
    expect(screen.getAllByText('ROOFTOP').length).toBeGreaterThan(0);
  });

  it('builds a découpage with durations and turns a shot into a storyboard frame', async () => {
    seedProject();
    useProjects.getState().patch({ script: SAMPLE_SCRIPT });
    const { user } = await renderApp('/decoupage');
    await user.click(screen.getByRole('button', { name: 'Add shot' }));
    await user.click(screen.getByRole('button', { name: 'Add shot' }));
    await user.selectOptions(screen.getAllByLabelText('size')[0], 'CU');
    expect(active().shots[0]).toMatchObject({ scene: 1, size: 'CU' });
    expect(screen.getByTestId('scene-duration')).toHaveTextContent('0:08');
    await user.click(screen.getAllByRole('button', { name: 'Storyboard frame' })[0]);
    expect(active().storyboard[0]).toMatchObject({ shotId: active().shots[0].id, size: 'CU' });
  });

  it('auto-schedules and opens a call sheet', async () => {
    seedProject();
    const { user } = await renderApp('/script');
    await user.click(screen.getByRole('button', { name: 'Load sample' }));
    await user.click(screen.getAllByRole('link', { name: /^schedule$/i })[0]);
    await screen.findByRole('heading', { level: 1, name: /schedule/i });
    await user.click(screen.getByRole('button', { name: /auto-schedule/i }));
    const days = active().schedule;
    expect(days.length).toBeGreaterThan(0);
    expect(days.flatMap((d) => d.sceneNumbers).sort()).toEqual([1, 2, 3, 4, 5]);
    await user.click(screen.getAllByRole('button', { name: /call sheet/i })[0]);
    const sheet = screen.getByTestId('call-sheet');
    expect(within(sheet).getByText('The Last Reel')).toBeInTheDocument();
  });

  it('prompts for a script before scheduling', async () => {
    seedProject();
    await renderApp('/schedule');
    expect(screen.getByText(/add a script/i)).toBeInTheDocument();
  });
});
