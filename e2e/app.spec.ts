import { test, expect, type Page } from '@playwright/test';

const SHOTS = process.env.SHOTS_DIR;
const snap = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${test.info().project.name}-${name}.png`, fullPage: false });
};

async function createProject(page: Page, title = 'The Last Reel') {
  await page.goto('/');
  await page.getByRole('button', { name: /start a project/i }).first().click();
  await page.getByLabel('Film title').fill(title);
  await page.getByLabel('Country / region').selectOption('iran');
  await page.getByRole('button', { name: 'Create project' }).click();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
}

test('landing page invites the user to start', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Make your film.');
  await snap(page, 'landing');
});

test('full flow: project → script → schedule → budget persists after reload', async ({ page }) => {
  await createProject(page);
  await snap(page, 'dashboard');

  await page.goto('/script');
  await page.getByRole('button', { name: 'Load sample' }).click();
  await page.getByRole('tab', { name: 'Breakdown' }).click();
  await expect(page.getByTestId('scene-count')).toHaveText('5');

  await page.goto('/schedule');
  await page.getByRole('button', { name: /auto-schedule/i }).click();
  await expect(page.getByTestId('shoot-days').getByRole('button', { name: /call sheet/i }).first()).toBeVisible();
  await snap(page, 'schedule');

  await page.goto('/budget');
  await expect(page.getByTestId('grand-total')).toContainText('Toman');
  await snap(page, 'budget');

  await page.reload();
  await expect(page.getByTestId('grand-total')).toContainText('Toman');
});

test('pipeline step drawer teaches and tracks progress', async ({ page }) => {
  await createProject(page);
  await page.goto('/pipeline/screenplay');
  const drawer = page.getByRole('dialog', { name: 'Development' });
  await expect(drawer.getByRole('heading', { name: 'Screenwriting' })).toBeVisible();
  await snap(page, 'step');
  await drawer.getByRole('tab', { name: /checklist/i }).click();
  await drawer.getByText('Finish the first draft').click();
  await expect(drawer.getByRole('tab', { name: /checklist 20%/i })).toBeVisible();
});

test('Persian mode renders right-to-left with Jalali dates', async ({ page }) => {
  await createProject(page);
  await page.getByRole('button', { name: /toggle language/i }).first().click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.goto('/schedule');
  await page.getByRole('tab', { name: 'جدول زمانی تولید' }).click();
  await expect(page.locator('main')).toContainText(/فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند/);
  await snap(page, 'persian');
});

test('academy and tools are browsable without a project', async ({ page }) => {
  await page.goto('/academy');
  await page.getByRole('link', { name: /director of photography/i }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Director of Photography' })).toBeVisible();
  await snap(page, 'academy');
  await page.goto('/tools');
  await page.getByRole('switch', { name: /iran-friendly only/i }).click();
  await expect(page.getByText('Kdenlive')).toBeVisible();
  await snap(page, 'tools');
});
