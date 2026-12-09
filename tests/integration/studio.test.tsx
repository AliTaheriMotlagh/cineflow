import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { screen, within, waitFor } from '@testing-library/react';
import { active, renderApp, resetStores, seedProject } from './helpers';
import { useProjects } from '@/store/projects';
import { useSettings } from '@/store/settings';
import { SAMPLE_SCRIPT } from '@/domain/screenplay';

beforeEach(resetStores);
afterEach(() => vi.unstubAllGlobals());

describe('Persian forms', () => {
  it('Jalali date picker shows Persian months and stores an ISO date', async () => {
    seedProject();
    useSettings.getState().setLang('fa');
    const { user } = await renderApp('/schedule');
    await user.click(screen.getByRole('tab', { name: 'جدول زمانی تولید' }));
    const field = screen.getByRole('button', { name: 'تاریخ شروع' });
    expect(field).toHaveTextContent(/خرداد ۱۴۰۵/); // 2026-06-01 = 11 Khordad 1405
    await user.click(field);
    const cal = screen.getByRole('dialog', { name: 'تقویم' });
    expect(within(cal).getByText('خرداد ۱۴۰۵')).toBeInTheDocument();
    await user.click(within(cal).getByRole('button', { name: '۲۰ خرداد ۱۴۰۵' }));
    expect(active().startDate).toBe('2026-06-10');
  });

  it('money fields accept Persian digits and group thousands', async () => {
    seedProject({ regionId: 'iran' });
    useSettings.getState().setLang('fa');
    const { user } = await renderApp('/budget');
    const rate = screen.getAllByLabelText('نرخ')[0];
    await user.clear(rate);
    await user.type(rate, '۲۵۰۰۰۰۰');
    expect(rate).toHaveValue('۲٬۵۰۰٬۰۰۰');
    expect(active().budget.lines[0].rate).toBe(2_500_000);
  });

  it('generated budgets and pipeline lessons are in Persian', async () => {
    useSettings.getState().setLang('fa');
    seedProject({ regionId: 'iran' });
    expect(active().budget.lines[0].description).toMatch(/[؀-ۿ]/);
    await renderApp('/pipeline/screenplay');
    const drawer = await screen.findByRole('dialog', { name: 'توسعه' });
    expect(within(drawer).getByText('پیش‌نویس اول را سریع و بدون ویرایش خودتان بنویسید.')).toBeInTheDocument();
    expect(within(drawer).getByText(/ارشاد/)).toBeInTheDocument();
  });
});

describe('Settings', () => {
  it('updates exchange rates live from tgju.org', async () => {
    const row = (p: string) => ({ data: [['1', '1', '1', p, '', '', '2026/12/08', '1405/09/17']] });
    vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(JSON.stringify(row(url.endsWith('price_dollar_rl') ? '2,895,000' : '3,183,700')))));
    const { user } = await renderApp('/settings');
    await user.click(screen.getByRole('button', { name: /update now/i }));
    await waitFor(() => expect(useSettings.getState().rates.IRT).toBe(289_500));
    expect(useSettings.getState().ratesInfo).toMatchObject({ source: 'tgju', jdate: '1405/09/17' });
    expect(screen.getByTestId('rate-USD')).toHaveTextContent('289,500 Toman');
    expect(await screen.findByText(/updated from tgju/i)).toBeInTheDocument();
  });

  it('switches the AI provider to OpenRouter', async () => {
    const { user } = await renderApp('/settings');
    await user.click(screen.getByRole('radio', { name: /openrouter/i }));
    await user.type(screen.getByLabelText('OpenRouter API key'), 'or-123');
    expect(useSettings.getState().ai).toMatchObject({ provider: 'openrouter', openrouterKey: 'or-123', openrouterModel: 'openrouter/auto' });
  });
});

describe('Studios', () => {
  it('storyboard: adds frames and plays the animatic', async () => {
    seedProject();
    useProjects.getState().patch({ script: SAMPLE_SCRIPT });
    const { user } = await renderApp('/storyboard');
    await user.click(screen.getByRole('button', { name: /add frame/i }));
    await user.click(screen.getByRole('button', { name: /add frame/i }));
    expect(active().storyboard).toHaveLength(2);
    await user.type(screen.getAllByLabelText('Action')[0], 'Sara opens the door');
    expect(active().storyboard[0].action).toBe('Sara opens the door');
    await user.click(screen.getByRole('button', { name: /play animatic/i }));
    expect(screen.getByRole('dialog', { name: 'Play animatic' })).toHaveTextContent('Sara opens the door');
  });

  it('moodboard: adds colours and notes', async () => {
    seedProject();
    const { user } = await renderApp('/moodboard');
    await user.click(screen.getByRole('button', { name: /add colour/i }));
    await user.click(screen.getByRole('button', { name: /add note/i }));
    expect(active().moodboard.map((m) => m.kind)).toEqual(['color', 'note']);
    expect(screen.getByText('Project palette')).toBeInTheDocument();
  });

  it('editing room: writes subtitles with timing', async () => {
    seedProject();
    const { user } = await renderApp('/edit');
    await user.click(screen.getByRole('tab', { name: 'Subtitles' }));
    await user.click(screen.getByRole('button', { name: /add at playhead/i }));
    await user.type(screen.getByLabelText('Text'), 'سلام');
    expect(active().subtitles[0]).toMatchObject({ start: 0, end: 2.5, text: 'سلام' });
    expect(screen.getByRole('button', { name: /export srt/i })).toBeEnabled();
  });

  it('calculators: storage and depth of field respond to inputs', async () => {
    const { user } = await renderApp('/calculators');
    expect(screen.getByTestId('storage-day')).toHaveTextContent('68 GB'); // H.264 100 Mb/s × 90 min
    const cams = screen.getByLabelText('Cameras');
    await user.clear(cams);
    await user.type(cams, '2');
    expect(screen.getByTestId('storage-day')).toHaveTextContent('135 GB');
    expect(screen.getByTestId('tc-out')).toHaveTextContent('00:00:10:00');
  });

  it('gear lab: compares cameras and adds a rental to the budget', async () => {
    seedProject();
    const before = active().budget.lines.length;
    const { user } = await renderApp('/gear');
    await user.click(screen.getByRole('button', { name: /compare canon eos c70/i }));
    expect(screen.getAllByText('Canon EOS C70').length).toBeGreaterThan(1);
    await user.click(screen.getAllByRole('button', { name: /add to gear list/i })[0]);
    expect(active().budget.lines.length).toBe(before + 1);
    await user.click(screen.getByRole('tab', { name: /lens & framing/i }));
    expect(screen.getAllByText('Horizontal field of view').length).toBe(2);
    await user.click(screen.getByRole('tab', { name: /microphones/i }));
    expect(screen.getAllByRole('img', { name: 'polar pattern' }).length).toBeGreaterThan(2);
  });

  it('locations: adds a location with permit status', async () => {
    seedProject({ regionId: 'iran' });
    const { user } = await renderApp('/locations');
    await user.click(screen.getByRole('button', { name: /add location/i }));
    expect(active().locations[0]).toMatchObject({ lat: 35.6997, lng: 51.338, permit: 'none' });
    await user.click(screen.getByRole('radio', { name: 'Approved' }));
    expect(active().locations[0].permit).toBe('approved');
  });

  it('costume desk: builds a costume plot per character and scene', async () => {
    seedProject();
    useProjects.getState().patch({ script: SAMPLE_SCRIPT });
    const { user } = await renderApp('/desks/costume');
    await user.click(screen.getByRole('button', { name: 'Add costume SARA 1' }));
    await user.type(screen.getByLabelText('Costume'), 'Grey raincoat');
    expect(active().costumes[0]).toMatchObject({ character: 'SARA', scene: 1, description: 'Grey raincoat', status: 'idea' });
  });

  it('command palette finds pipeline steps', async () => {
    const { user } = await renderApp('/');
    await user.keyboard('{Control>}k{/Control}');
    await user.type(screen.getByLabelText(/search pages/i), 'color grad');
    await user.keyboard('{Enter}');
    expect(await screen.findByRole('dialog', { name: 'Post-production' })).toHaveTextContent('Color grading');
  });
});
