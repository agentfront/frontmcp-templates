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

export const story = (page: Page) => page.locator('.story');
export const talk = (page: Page) => page.locator('.talk');
export const asker = (page: Page, name: string) => story(page).getByRole('listitem').filter({ hasText: name });
export const answers = (page: Page) => page.locator('#answers');
export const breakIn = (page: Page) => page.locator('#break-in');
export const openKey = (page: Page) => page.locator('#open-key');
export const workbench = (page: Page) => page.locator('#you');
export const litRooms = (page: Page) => page.locator('.scene .room.is-lit').evaluateAll((rooms) => rooms.map((room) => (room as SVGElement).dataset.room).sort());

/** The page with every movement already at its end: all three have asked, and Olive is at home. */
export async function openStill(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(talk(page)).toContainText('Mailboxes 3 and 5 are full.');
}
