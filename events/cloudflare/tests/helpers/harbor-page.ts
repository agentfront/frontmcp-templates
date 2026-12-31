import { randomInt } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import { expect, test as base, type Page } from '@playwright/test';

/** Every test comes from a network of its own, so the limits of one visitor don't count them together. */
export const test = base.extend<{ appAddress: string }>({
  extraHTTPHeaders: async ({}, use) => {
    // Cloudflare refuses a request that brings this header itself
    await use(process.env.BASE_URL ? {} : { 'cf-connecting-ip': `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` });
  },
  /** Where a made-up AI app on this computer waits for its key. */
  appAddress: async ({}, use) => {
    const app = createServer((_request, response) => response.end('the app is connected'));
    await new Promise<void>((resolve) => app.listen(0, 'localhost', resolve));
    await use(`http://localhost:${(app.address() as AddressInfo).port}/callback`);
    app.closeAllConnections();
    app.close();
  },
});

export const yourTurn = (page: Page) => page.getByRole('region', { name: 'Your turn' });
export const talk = (page: Page) => page.locator('.talk');
export const letters = (page: Page) => page.locator('#letters');
export const requests = (page: Page) => page.locator('#requests');
export const who = (page: Page, name: string) => page.locator('.story dl > div').filter({ hasText: name });
export const shipRow = (page: Page, ship: string) => letters(page).getByRole('listitem').filter({ hasText: ship }).filter({ has: page.getByRole('checkbox') });

/** The page with every movement already at its end. */
export async function openStill(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(yourTurn(page)).toContainText('The Aurora waits outside');
}
