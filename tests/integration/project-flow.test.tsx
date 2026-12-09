import { describe, it, expect, beforeEach } from 'vitest';
import { screen, within } from '@testing-library/react';
import { active, renderApp, resetStores } from './helpers';

beforeEach(resetStores);

describe('Project lifecycle', () => {
  it('creates a project with the wizard and lands on the dashboard', async () => {
    const { user } = await renderApp('/');
    await user.click(screen.getAllByRole('button', { name: /start a project/i })[0]);
    const dialog = screen.getByRole('dialog', { name: 'New project' });
    await user.type(within(dialog).getByLabelText('Film title'), 'Night Bus');
    await user.click(within(dialog).getByRole('button', { name: /next/i }));
    await user.click(await within(dialog).findByRole('radio', { name: /documentary/i }));
    await user.click(within(dialog).getByRole('button', { name: /next/i }));
    await user.click(await within(dialog).findByRole('radio', { name: /iran/i }));
    await user.click(within(dialog).getByRole('button', { name: 'Create project' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Night Bus' })).toBeInTheDocument();
    expect(screen.getByText(/Your next step/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Idea & concept' })).toBeInTheDocument();
    expect(active().budget.currency).toBe('IRT');
    expect(active().format).toBe('documentary');
    expect(screen.getAllByText(/Toman/).length).toBeGreaterThan(0);
  });

  it('ticks a step checklist and the guided next step moves forward', async () => {
    const { user } = await renderApp('/');
    await user.click(screen.getAllByRole('button', { name: /start a project/i })[0]);
    await user.type(screen.getByLabelText('Film title'), 'Doc');
    await user.click(screen.getByRole('button', { name: /next/i }));
    await user.click(screen.getByRole('button', { name: /next/i }));
    await user.click(screen.getByRole('button', { name: 'Create project' }));

    await user.click(screen.getByRole('button', { name: /^open/i }));
    const drawer = await screen.findByRole('dialog', { name: 'Development' });
    void 0;
    await user.click(within(drawer).getByRole('tab', { name: /checklist/i }));
    const boxes = within(drawer).getAllByRole('checkbox');
    for (const b of boxes) await user.click(b);
    expect(Object.keys(active().checks)).toHaveLength(boxes.length);
    expect(within(drawer).getByRole('tab', { name: /checklist 100%/i })).toBeInTheDocument();

    await user.click(within(drawer).getByRole('button', { name: 'Close' }));
    await user.click(screen.getAllByRole('link', { name: /dashboard/i })[0]);
    expect(await screen.findByRole('heading', { level: 2, name: 'Research & story world' })).toBeInTheDocument();
  });

  it('adds and completes a task', async () => {
    const { user } = await renderApp('/');
    await user.click(screen.getAllByRole('button', { name: /start a project/i })[0]);
    await user.type(screen.getByLabelText('Film title'), 'Tasky');
    await user.click(screen.getByRole('button', { name: /next/i }));
    await user.click(screen.getByRole('button', { name: /next/i }));
    await user.click(screen.getByRole('button', { name: 'Create project' }));
    await user.type(screen.getByLabelText('Add a task…'), 'Book DP{enter}');
    await user.click(screen.getByRole('button', { name: 'Book DP' }));
    expect(active().tasks[0]).toMatchObject({ title: 'Book DP', done: true });
  });
});
