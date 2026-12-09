import { describe, it, expect, beforeEach } from 'vitest';
import { screen, within } from '@testing-library/react';
import { active, renderApp, resetStores, seedProject } from './helpers';
import { summarize } from '@/domain/budget';

beforeEach(resetStores);

describe('Budget planner', () => {
  it('shows the generated budget total', async () => {
    seedProject();
    await renderApp('/budget');
    const total = summarize(active().budget).grandTotal;
    expect(screen.getByTestId('grand-total')).toHaveTextContent(`$${Math.round(total).toLocaleString('en-US')}`);
  });

  it('adds a line, edits it and the totals update', async () => {
    seedProject();
    const { user } = await renderApp('/budget');
    const before = summarize(active().budget).subtotal;
    await user.click(screen.getByRole('button', { name: /add line marketing/i }));
    const line = active().budget.lines.at(-1)!;
    expect(line.section).toBe('other');
    const rows = screen.getAllByRole('row').filter((r) => within(r).queryByDisplayValue('New item'));
    const rate = within(rows[0]).getByLabelText('Rate');
    await user.clear(rate);
    await user.type(rate, '1000');
    expect(summarize(active().budget).subtotal).toBe(before + 1000);
    await user.click(within(rows[0]).getByRole('button', { name: 'Delete' }));
    expect(summarize(active().budget).subtotal).toBe(before);
  });

  it('re-estimates for another country and currency', async () => {
    seedProject();
    const { user } = await renderApp('/budget');
    await user.click(screen.getByRole('button', { name: /estimate budget/i }));
    const dialog = screen.getByRole('dialog', { name: 'Estimate budget' });
    await user.selectOptions(within(dialog).getByLabelText('Country / region'), 'iran');
    expect(within(dialog).getByTestId('estimate-preview')).toHaveTextContent('Toman');
    await user.click(within(dialog).getByRole('button', { name: /generate budget/i }));
    expect(active().budget.currency).toBe('IRT');
  });

  it('converts the whole budget to another currency', async () => {
    seedProject();
    const { user } = await renderApp('/budget');
    const usd = summarize(active().budget).subtotal;
    await user.selectOptions(screen.getByLabelText('Convert currency'), 'EUR');
    expect(active().budget.currency).toBe('EUR');
    expect(summarize(active().budget).subtotal).toBeGreaterThan(usd * 0.85);
    expect(summarize(active().budget).subtotal).toBeLessThan(usd * 0.99);
  });
});
