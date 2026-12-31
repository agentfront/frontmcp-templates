import { defineConfig, devices } from '@playwright/test';

const { BASE_URL, TEST_PORT = '4480', TEST_REDIS_URL } = process.env;
const port = Number(TEST_PORT);
const at = (place: number) => `http://localhost:${port + place}`;
const [url, bareUrl, oneUrl, otherUrl, upstashUrl] = [0, 1, 2, 3, 4].map(at) as [string, string, string, string, string];
const desktop = { ...devices['Desktop Chrome'], channel: 'chromium', viewport: { width: 1440, height: 900 } };
const phone = { ...desktop, viewport: { width: 390, height: 844 }, hasTouch: true };

const serve = (address: string, env: Record<string, string>) => ({
  command: `npm run start -- -p ${new URL(address).port}`,
  url: `${address}/icon.svg`,
  env,
  reuseExistingServer: !process.env.CI,
});

/** Two servers that share one Redis, as two machines of a deployment do. */
const shared = { KV_REST_API_URL: upstashUrl, KV_REST_API_TOKEN: 'made-up' };
const redisServers = [
  { command: `node tests/helpers/fake-upstash.ts ${TEST_REDIS_URL} ${new URL(upstashUrl).port}`, url: upstashUrl },
  serve(oneUrl, shared),
  serve(otherUrl, shared),
];

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // Enough for a machine that draws few pictures a second: things move slower there
  timeout: 240_000,
  expect: { timeout: 30_000 },
  use: { baseURL: BASE_URL || url, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', testMatch: ['page.spec.ts', 'widget.spec.ts', 'chat.spec.ts'], use: desktop },
    { name: 'phone', testMatch: ['page.spec.ts', 'widget.spec.ts', 'chat.spec.ts'], use: phone },
    ...(BASE_URL ? [] : [{ name: 'no store', testMatch: 'no-store.spec.ts', use: { ...desktop, baseURL: bareUrl } }]),
    ...(TEST_REDIS_URL && !BASE_URL ? [{ name: 'two servers', testMatch: 'two-servers.spec.ts', use: { ...desktop, baseURL: oneUrl }, metadata: { otherUrl } }] : []),
  ],
  // With BASE_URL the tests run against that address, and start no server
  webServer: BASE_URL ? undefined : [serve(url, { MEMORY_STORE: 'on' }), serve(bareUrl, {}), ...(TEST_REDIS_URL ? redisServers : [])],
});
