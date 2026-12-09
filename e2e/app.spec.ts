import { test, expect, type Page } from '@playwright/test';

const SHOTS = process.env.SHOTS_DIR;
const snap = async (page: Page, name: string) => {
  // Guard: no page may be wider than the device (mobile browsers would zoom the whole UI out)
  const vw = page.viewportSize()!.width;
  const widths = await page.evaluate(() => [window.innerWidth, document.documentElement.scrollWidth]);
  expect(widths, `${name} overflows the viewport`).toEqual([vw, vw]);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${test.info().project.name}-${name}.png`, fullPage: false });
};

async function createProject(page: Page, title = 'The Last Reel') {
  await page.goto('/');
  await page.getByRole('button', { name: /start a project/i }).first().click();
  await page.getByLabel('Film title').fill(title);
  await page.getByRole('button', { name: /next/i }).click();
  await page.getByRole('button', { name: /next/i }).click();
  await page.getByRole('radio', { name: /iran/i }).click();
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

test('Persian studios: découpage, storyboard, gear lab, locations, desks', async ({ page }) => {
  test.setTimeout(90_000);
  await createProject(page);
  await page.getByRole('button', { name: /toggle language/i }).first().click();
  await page.goto('/script');
  await page.getByRole('button', { name: 'بارگذاری نمونه' }).click();

  await page.goto('/decoupage');
  await page.getByRole('button', { name: 'افزودن نما' }).click();
  await page.getByRole('button', { name: 'افزودن نما' }).click();
  await snap(page, 'fa-decoupage');
  await page.getByRole('tab', { name: 'نقشه میزانسن' }).click();
  await page.getByRole('button', { name: 'دوربین' }).first().click();
  await page.getByRole('button', { name: 'بازیگر' }).first().click();
  await snap(page, 'fa-blocking');
  await page.getByRole('tab', { name: 'کتابخانه حرکت دوربین' }).click();
  await snap(page, 'fa-moves');

  await page.goto('/storyboard');
  await page.getByRole('button', { name: 'ساخت فریم از دکوپاژ' }).click();
  await expect(page.getByTestId('frames')).toBeVisible();
  await page.getByRole('button', { name: 'طراحی' }).first().click({ force: true });
  const canvas = page.getByLabel('طراحی فریم').first();
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + 50, box.y + 50);
  await page.mouse.down();
  await page.mouse.move(box.x + 250, box.y + 160, { steps: 8 });
  await page.mouse.up();
  await snap(page, 'fa-sketch');
  await page.getByRole('button', { name: 'ذخیره فریم' }).click();
  await expect(page.locator('[data-testid="frames"] img').first()).toBeVisible();
  await snap(page, 'fa-storyboard');

  await page.goto('/gear');
  await snap(page, 'fa-gear-cameras');
  await page.getByRole('tab', { name: 'لنز و قاب' }).click();
  await snap(page, 'fa-gear-lens');
  await page.getByRole('tab', { name: 'نور و رنگ' }).click();
  await snap(page, 'fa-gear-light');
  await page.getByRole('tab', { name: 'میکروفن‌ها' }).click();
  await snap(page, 'fa-gear-mics');

  await page.goto('/locations');
  await page.getByRole('button', { name: 'افزودن لوکیشن' }).click();
  await expect(page.getByTestId('map')).toBeVisible();
  await page.waitForTimeout(1500);
  await snap(page, 'fa-locations');

  await page.goto('/desks/costume');
  await expect(page.getByRole('heading', { level: 1, name: 'طراح لباس' })).toBeVisible();
  await snap(page, 'fa-desk-costume');
  await page.goto('/calculators');
  await snap(page, 'fa-calculators');
  await page.goto('/settings');
  await snap(page, 'fa-settings');
  await page.goto('/');
  await snap(page, 'fa-dashboard');
});
