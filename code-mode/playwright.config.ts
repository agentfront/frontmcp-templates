import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:4320';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  use: { baseURL: url, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chromium' } },
    { name: 'phone', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
  webServer: { command: 'npm run start -- -p 4320', url, reuseExistingServer: !process.env.CI },
});
