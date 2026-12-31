import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { defineConfig, devices } from '@playwright/test';

const { BASE_URL, TEST_PORT = '4470' } = process.env;
const port = Number(TEST_PORT);
const at = (place: number) => `http://localhost:${port + place}`;
const [url, providerUrl, bareUrl, madeUpProviderUrl] = [0, 1, 2, 8].map(at) as [string, string, string, string];
const desktop = { ...devices['Desktop Chrome'], channel: 'chromium' };
const phone = { ...desktop, viewport: { width: 390, height: 844 }, hasTouch: true };

/** Each Worker starts with an empty store of its own. */
const serve = (address: string, settings: Record<string, string>) => ({
  command: [
    `npm run start -- --port ${new URL(address).port} --persist-to ${mkdtempSync(join(tmpdir(), 'house-'))}`,
    ...Object.entries(settings).map(([name, value]) => `--var ${name}:${value}`),
  ].join(' '),
  url: `${address}/icon.svg`,
  reuseExistingServer: !process.env.CI,
});

const needed = (address: string) => ({ SITE_URL: address, JWT_SECRET: 'made-up-for-tests-only-0123456789' });

/** A made-up provider that signs everybody in as this person, and a Worker that uses it. */
const account = { sub: 'u-1', name: 'Kim', email: 'caretaker@example.com', email_verified: true };
const provider = { SIGN_IN_PROVIDER: madeUpProviderUrl, SIGN_IN_CLIENT_ID: 'house', SIGN_IN_CLIENT_SECRET: 'made-up-for-tests-only' };

/** Tests that need a Worker with other settings. */
const ownServerProjects = [
  { name: 'provider', testMatch: 'provider.spec.ts', use: { ...desktop, baseURL: providerUrl } },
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
  webServer: BASE_URL
    ? undefined
    : [
        { command: `node tests/helpers/made-up-provider.ts ${new URL(madeUpProviderUrl).port} '${JSON.stringify(account)}'`, url: `${madeUpProviderUrl}/jwks` },
        serve(url, needed(url)),
        serve(providerUrl, { ...needed(providerUrl), ...provider }),
        serve(bareUrl, {}),
      ],
});
