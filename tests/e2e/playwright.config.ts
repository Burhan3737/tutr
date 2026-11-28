import { defineConfig, devices } from '@playwright/test';

// The design under test (TUTR_DESIGN; see fixtures/hub.ts). Each design keeps its own results and report, so runs
// against different designs can go on at the same time without clearing each other's files.
const DESIGN = (process.env.TUTR_DESIGN || 'classic').trim().toLowerCase();
const OUT = DESIGN === 'classic' ? './.runs' : `./.runs/design-${DESIGN}`;

/**
 * Tutr end-to-end workflow suite. Each test starts its own hub (fixtures/hub.ts) on a copy of a library with the
 * AI and speech models faked (harness/fake_hub.py), so tests are independent and can run in parallel.
 */
export default defineConfig({
  testDir: './specs',
  outputDir: `${OUT}/results`,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: `${OUT}/report`, open: 'never' }]],
  use: {
    viewport: { width: 1400, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    permissions: ['microphone', 'clipboard-read', 'clipboard-write'],
    launchOptions: {
      args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'],
    },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1400, height: 900 } }, testIgnore: /\.mobile\.spec\.ts/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /\.mobile\.spec\.ts/ },
  ],
});
