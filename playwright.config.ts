import { defineConfig, devices } from '@playwright/test';

/**
 * Uses the locally installed Google Chrome by default (PW_CHANNEL=chrome), so no browser
 * download is needed — useful where the Playwright CDN is unreachable. Set PW_CHANNEL=chromium
 * to use Playwright's bundled browser instead (after `npx playwright install chromium`).
 */
const channel = process.env.PW_CHANNEL ?? 'chrome';

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], ...(channel === 'chromium' ? {} : { channel }) } },
    { name: 'mobile', use: { ...devices['Pixel 7'], ...(channel === 'chromium' ? {} : { channel }) } },
  ],
  webServer: { command: 'npx vite build && npx vite preview --port 4173 --strictPort', port: 4173, reuseExistingServer: !process.env.CI, timeout: 120_000 },
});
