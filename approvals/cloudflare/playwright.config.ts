import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { defineConfig, devices } from '@playwright/test';

const { BASE_URL, TEST_PORT = '4320' } = process.env;
const port = Number(TEST_PORT);
const [url, lockedUrl] = [`http://localhost:${port}`, `http://localhost:${port + 1}`];
const phone = { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, hasTouch: true };

/** A made-up password for the second server, which has one desk behind it. */
const APPROVER_PASSWORD = 'made-up-for-tests-only';

/** Each server starts with an empty store of its own. */
const serve = (at: string, settings: string[]) => ({
  command: `npm run start -- --port ${new URL(at).port} --persist-to ${mkdtempSync(join(tmpdir(), 'refunds-'))} ${settings.map((setting) => `--var ${setting}`).join(' ')}`,
  url: `${at}/icon.svg`,
  reuseExistingServer: !process.env.CI,
});

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // Enough for a machine that draws few pictures a second: things move slower there
  timeout: 240_000,
  expect: { timeout: 30_000 },
  use: { baseURL: BASE_URL || url, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', testMatch: 'page.spec.ts', use: { ...devices['Desktop Chrome'], channel: 'chromium' } },
    { name: 'phone', testMatch: 'page.spec.ts', use: phone },
    ...(BASE_URL ? [] : [{ name: 'password', testMatch: 'password.spec.ts', use: { ...devices['Desktop Chrome'], channel: 'chromium', baseURL: lockedUrl } }]),
  ],
  // With BASE_URL the tests run against that address, and start no server
  webServer: BASE_URL ? undefined : [serve(url, []), serve(lockedUrl, [`APPROVER_PASSWORD:${APPROVER_PASSWORD}`])],
});
