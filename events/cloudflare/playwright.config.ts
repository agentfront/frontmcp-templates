import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { defineConfig, devices } from '@playwright/test';

const { BASE_URL, TEST_PORT = '4370' } = process.env;
const port = Number(TEST_PORT);
const at = (place: number) => `http://localhost:${port + place}`;
const [url, lockedUrl, bareUrl] = [0, 1, 2].map(at) as [string, string, string];
const desktop = { ...devices['Desktop Chrome'], channel: 'chromium' };
const phone = { ...desktop, viewport: { width: 390, height: 844 }, hasTouch: true };

/** A made-up password for the second Worker, which has one harbor behind it. */
const HARBOR_PASSWORD = 'made-up-for-tests-only';

/** Each Worker starts with an empty store of its own. */
const serve = (address: string, settings: Record<string, string>) => ({
  command: [
    `npm run start -- --port ${new URL(address).port} --persist-to ${mkdtempSync(join(tmpdir(), 'harbor-'))}`,
    ...Object.entries(settings).map(([name, value]) => `--var ${name}:${value}`),
  ].join(' '),
  url: `${address}/icon.svg`,
  reuseExistingServer: !process.env.CI,
});

const needed = (address: string) => ({ SITE_URL: address, JWT_SECRET: 'made-up-for-tests-only-0123456789' });

/** Tests that need a Worker with other settings. */
const ownServerProjects = [
  { name: 'password', testMatch: 'password.spec.ts', use: { ...desktop, baseURL: lockedUrl } },
  { name: 'no settings', testMatch: 'no-settings.spec.ts', use: { ...desktop, baseURL: bareUrl } },
];

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // Enough for a machine that draws few pictures a second: things move slower there
  timeout: 240_000,
  expect: { timeout: 30_000 },
  use: { baseURL: BASE_URL || url, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', testMatch: ['page.spec.ts', 'chat.spec.ts'], use: desktop },
    { name: 'phone', testMatch: ['page.spec.ts', 'chat.spec.ts'], use: phone },
    ...(BASE_URL ? [] : ownServerProjects),
  ],
  // With BASE_URL the tests run against that address, and start no server
  webServer: BASE_URL ? undefined : [serve(url, needed(url)), serve(lockedUrl, { ...needed(lockedUrl), HARBOR_PASSWORD }), serve(bareUrl, {})],
});
