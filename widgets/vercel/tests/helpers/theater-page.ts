import { randomInt } from 'node:crypto';

import { expect, test as base, type Locator, type Page } from '@playwright/test';

/** Every test comes from a network of its own, so the limits of one visitor don't count them together. */
export const test = base.extend({
  extraHTTPHeaders: async ({}, use) => {
    await use({ 'x-real-ip': `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` });
  },
});

export const story = (page: Page) => page.locator('.story');
export const compare = (page: Page) => page.locator('#compare');
export const tricks = (page: Page) => page.locator('#tricks');
export const workbench = (page: Page) => page.locator('#tools');
export const knows = (page: Page) => story(page).getByRole('region', { name: 'What the model knows' });
export const map = (place: Locator) => place.frameLocator('iframe[title="Seat map"]');
export const seat = (place: Locator, id: string) => map(place).getByRole('button', { name: new RegExp(`^${id},`) });

/** Picks a seat, and makes sure that it is picked. Chrome drops a click in the first moment of a new frame. */
export async function pick(place: Locator, id: string) {
  await expect(async () => {
    if ((await seat(place, id).getAttribute('aria-pressed')) === 'false') await seat(place, id).click();
    await expect(seat(place, id)).toHaveAttribute('aria-pressed', 'true', { timeout: 500 });
  }).toPass({ timeout: 10_000 });
}

/** Presses Hold, and presses again when Chrome dropped the click, because the frame had just moved. */
export async function hold(place: Locator) {
  const button = map(place).getByRole('button', { name: 'Hold' });
  const status = map(place).getByRole('status');
  await button.click();
  await expect(async () => {
    const isDropped = (await button.count()) === 1 && (await status.textContent())?.trim() === 'Seats with a number are free.';
    if (isDropped) await button.click();
    expect(isDropped).toBe(false);
  }).toPass({ timeout: 10_000, intervals: [500] });
}

/** The page with every movement already at its end, and Friday's seat map in the chat. */
export async function openStill(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(seat(story(page), 'D6')).toBeVisible({ timeout: 15_000 });
}

/** Every error that the browser writes down while a test runs. */
export function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}
