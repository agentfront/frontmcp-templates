import { defineConfig, devices } from '@playwright/test';

const { BASE_URL, TEST_PORT = '4420' } = process.env;
const url = `http://localhost:${TEST_PORT}`;
const desktop = { ...devices['Desktop Chrome'], channel: 'chromium', viewport: { width: 1440, height: 900 } };
const phone = { ...desktop, viewport: { width: 390, height: 844 }, hasTouch: true };

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // Enough for a machine that draws few pictures a second: things move slower there
  timeout: 240_000,
  expect: { timeout: 30_000 },
  use: { baseURL: BASE_URL || url, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: desktop },
    { name: 'phone', use: phone },
  ],
  // With BASE_URL the tests run against that address, and start no server
  webServer: BASE_URL ? undefined : { command: `npm run start -- --port ${TEST_PORT}`, url: `${url}/icon.svg`, reuseExistingServer: !process.env.CI },
});
