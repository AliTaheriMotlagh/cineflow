import { describe, it, expect, beforeEach } from 'vitest';
import { screen, within } from '@testing-library/react';
import { active, renderApp, resetStores, seedProject } from './helpers';
import { useProjects } from '@/store/projects';
import { SAMPLE_SCRIPT } from '@/domain/screenplay';

beforeEach(resetStores);

describe('Casting', () => {
  it('imports characters, ranks performers and moves them through auditions', async () => {
    seedProject();
    useProjects.getState().patch({ script: SAMPLE_SCRIPT });
    const { user } = await renderApp('/casting');
    await user.click(screen.getByRole('button', { name: /import characters/i }));
    expect(active().roles.map((r) => r.name)).toEqual(expect.arrayContaining(['SARA', 'KIAN']));

    await user.click(screen.getByRole('tab', { name: 'Talent pool' }));
    await user.type(screen.getByLabelText('talent name'), 'Leila Hatami');
    await user.click(screen.getByRole('button', { name: /add performer/i }));
    expect(active().talents).toHaveLength(1);

    await user.click(screen.getByRole('tab', { name: 'Roles' }));
    await user.click(screen.getAllByTitle('Add to auditions')[0]);
    expect(active().auditions[0].stage).toBe('applied');

    await user.click(screen.getByRole('tab', { name: 'Casting board' }));
    await user.click(screen.getByRole('button', { name: /advance leila/i }));
    expect(within(screen.getByTestId('stage-audition')).getByText('Leila Hatami')).toBeInTheDocument();
  });

  it('writes a casting call', async () => {
    seedProject();
    useProjects.getState().addItem('roles', { id: 'r1', name: 'SARA', description: 'Archivist', gender: 'female', ageMin: 28, ageMax: 36, skills: [], languages: [] });
    const { user } = await renderApp('/casting');
    await user.click(screen.getByRole('button', { name: /casting call/i }));
    expect(screen.getByRole('dialog', { name: 'Casting call' })).toHaveTextContent('Role: SARA');
  });
});
