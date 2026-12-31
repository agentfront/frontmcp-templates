import { defineConfig, devices } from '@playwright/test';

const { BASE_URL, TEST_PORT = '4470', TEST_REDIS_URL } = process.env;
const port = Number(TEST_PORT);
const at = (place: number) => `http://localhost:${port + place}`;
const [url, providerUrl, bareUrl, oneUrl, otherUrl, upstashUrl, madeUpProviderUrl] = [0, 1, 2, 5, 6, 7, 8].map(at) as [string, string, string, string, string, string, string];
const desktop = { ...devices['Desktop Chrome'], channel: 'chromium' };
const phone = { ...desktop, viewport: { width: 390, height: 844 }, hasTouch: true };

const serve = (address: string, env: Record<string, string>) => ({
  command: `npm run start -- -p ${new URL(address).port}`,
  url: `${address}/icon.svg`,
  env,
  reuseExistingServer: !process.env.CI,
});

/** A made-up provider that signs everybody in as this person, and a server that uses it. */
const account = { sub: 'u-1', name: 'Kim', email: 'caretaker@example.com', email_verified: true };
const providerServers = [
  { command: `node tests/helpers/made-up-provider.ts ${new URL(madeUpProviderUrl).port} '${JSON.stringify(account)}'`, url: `${madeUpProviderUrl}/jwks` },
  serve(providerUrl, { MEMORY_STORE: 'on', SIGN_IN_PROVIDER: madeUpProviderUrl, SIGN_IN_CLIENT_ID: 'house', SIGN_IN_CLIENT_SECRET: 'made-up-for-tests-only' }),
];

/** Two servers with one address that share one Redis, as two machines of a deployment do. */
const shared = { SITE_URL: oneUrl, JWT_SECRET: 'made-up-for-tests-only-0123456789', REDIS_URL: TEST_REDIS_URL ?? '', KV_REST_API_URL: upstashUrl, KV_REST_API_TOKEN: 'made-up' };
const redisServers = [
  { command: `node tests/helpers/fake-upstash.ts ${TEST_REDIS_URL} ${new URL(upstashUrl).port}`, url: upstashUrl },
  serve(oneUrl, shared),
  serve(otherUrl, shared),
];

/** Tests that need a server with other settings. */
const ownServerProjects = [
  { name: 'provider', testMatch: 'provider.spec.ts', use: { ...desktop, baseURL: providerUrl } },
  { name: 'no store', testMatch: 'no-store.spec.ts', use: { ...desktop, baseURL: bareUrl } },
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
    ...(TEST_REDIS_URL && !BASE_URL ? [{ name: 'two servers', testMatch: 'two-servers.spec.ts', use: { ...desktop, baseURL: oneUrl }, metadata: { otherUrl } }] : []),
  ],
  // With BASE_URL the tests run against that address, and start no server
  webServer: BASE_URL ? undefined : [serve(url, { MEMORY_STORE: 'on' }), ...providerServers, serve(bareUrl, {}), ...(TEST_REDIS_URL ? redisServers : [])],
});
