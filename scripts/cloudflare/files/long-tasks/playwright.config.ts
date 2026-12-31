import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { defineConfig, devices } from '@playwright/test';

const { BASE_URL, TEST_PORT = '4410' } = process.env;
const port = Number(TEST_PORT);
const url = `http://localhost:${port}`;
const desktop = { ...devices['Desktop Chrome'], channel: 'chromium', viewport: { width: 1440, height: 900 } };
const phone = { ...desktop, viewport: { width: 390, height: 844 }, hasTouch: true };

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // Enough for a machine that draws few pictures a second: things move slower there
  timeout: 240_000,
  expect: { timeout: 30_000 },
  // Ten pictures can be at work at the same time, and most tests start one
  workers: 4,
  use: { baseURL: BASE_URL || url, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', testIgnore: 'restart.spec.ts', use: desktop },
    { name: 'phone', testIgnore: 'restart.spec.ts', use: phone },
    ...(BASE_URL ? [] : [{ name: 'restart', testMatch: 'restart.spec.ts', use: { baseURL: `http://localhost:${port + 1}`, extraHTTPHeaders: { 'x-telescope': 'quick' } } }]),
  ],
  // With BASE_URL the tests run against that address, and start no server. The Worker starts with an empty store of its own
  webServer: BASE_URL
    ? undefined
    : {
        command: `npm run start -- --port ${port} --persist-to ${mkdtempSync(join(tmpdir(), 'observatory-'))} --var PICTURES_AN_HOUR:100`,
        url: `${url}/icon.svg`,
        reuseExistingServer: !process.env.CI,
      },
});
