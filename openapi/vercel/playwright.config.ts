import { defineConfig, devices } from '@playwright/test';

const { BASE_URL, PORT = '4320' } = process.env;
const localUrl = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // Enough for a machine that draws few pictures a second: things move slower there
  timeout: 240_000,
  expect: { timeout: 30_000 },
  use: { baseURL: BASE_URL || localUrl, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chromium' } },
    { name: 'phone', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
  // With BASE_URL the tests run against that address, and start no server
  webServer: BASE_URL ? undefined : { command: `npm run start -- --port ${PORT}`, url: localUrl, reuseExistingServer: !process.env.CI },
});
