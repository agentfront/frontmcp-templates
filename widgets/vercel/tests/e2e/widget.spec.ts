import { expect } from '@playwright/test';

import { collectErrors, knows, map, openStill, pick, seat, story, test } from '../helpers/theater-page';

test('a person picks seats, holds them and gives them back, and the model knows', async ({ page }) => {
  const errors = collectErrors(page);
  await openStill(page);
  await pick(story(page), 'D6');
  await pick(story(page), 'D7');
  await expect(knows(page)).toContainText('D6, D7');
  await expect(knows(page)).toContainText('€68');
  await expect(knows(page)).toContainText('heldno');

  await map(story(page)).getByRole('button', { name: 'Hold' }).click();
  await expect(map(story(page)).getByText(/^[45]:\d\d left$/)).toBeVisible();
  const code = await map(story(page)).locator('code').innerText();
  expect(code).toMatch(/^\w{4}-\w{4}$/);
  await expect(knows(page)).toContainText('heldyes');
  await expect(knows(page)).toContainText(code);

  await map(story(page)).getByRole('button', { name: 'Give back' }).click();
  await expect(map(story(page)).getByRole('status')).toHaveText('D6 and D7 are free again.');
  await expect(knows(page)).toContainText('heldno');
  expect(errors).toEqual([]);
});

test('works with the keyboard alone', async ({ page }) => {
  await openStill(page);
  await seat(story(page), 'A3').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(seat(story(page), 'D3')).toBeFocused();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await expect(map(story(page)).getByRole('status')).toHaveText('D10 is taken.');
  for (let steps = 0; steps < 3; steps++) await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Space');
  await expect(seat(story(page), 'D7')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Tab');
  await expect(map(story(page)).getByRole('button', { name: 'Hold' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(knows(page)).toContainText('heldyes');
});

test('tells a screen reader the row, the price and what is taken', async ({ page }) => {
  await openStill(page);
  const grid = map(story(page)).getByRole('grid', { name: 'Seats, the stage is in front of row A' });
  await expect(grid.getByRole('row')).toHaveCount(8);
  await expect(grid.getByRole('gridcell')).toHaveCount(80);
  await expect(grid.getByRole('rowgroup', { name: 'Front, €42 a seat' })).toBeVisible();
  await expect(grid.getByRole('button', { name: 'D6, €34, at the aisle' })).toHaveAttribute('aria-pressed', 'false');
  await expect(grid.getByRole('button', { name: 'D5, taken, at the aisle' })).toHaveAttribute('aria-disabled', 'true');
});

test('picks no more seats than the server allows', async ({ page }) => {
  await openStill(page);
  for (const id of ['H2', 'H3', 'H4', 'H5', 'H8', 'H9']) await pick(story(page), id);
  await seat(story(page), 'H10').click();
  await expect(map(story(page)).getByRole('status')).toHaveText('You can hold up to 6 seats.');
  await expect(knows(page)).toContainText('H2, H3, H4, H5, H8, H9');
});

test('keeps the picked seats on the whole screen, and comes back with Escape', async ({ page }) => {
  await openStill(page);
  await pick(story(page), 'E8');
  await map(story(page)).getByRole('button', { name: 'Larger map' }).click();
  const frame = story(page).locator('iframe');
  const { width, height } = page.viewportSize()!;
  await expect.poll(async () => (await frame.boundingBox())!.width).toBeGreaterThanOrEqual(width - 20);
  expect((await frame.boundingBox())!.height).toBeGreaterThan(height * 0.7);
  await expect(seat(story(page), 'E8')).toHaveAttribute('aria-pressed', 'true');
  await story(page).getByRole('button', { name: 'Back to the chat' }).focus();
  await page.keyboard.press('Escape');
  await expect(map(story(page)).getByRole('button', { name: 'Larger map' })).toBeVisible();
  await expect(seat(story(page), 'E8')).toHaveAttribute('aria-pressed', 'true');
});

test('follows the colors of the chat', async ({ page }) => {
  const background = () => map(story(page)).locator('main').evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('color-scheme'));
  await page.emulateMedia({ colorScheme: 'light' });
  await openStill(page);
  const light = await background();
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await expect.poll(background).not.toBe(light);
});

test('fits a chat that is 320 pixels wide', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openStill(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  expect(await map(story(page)).locator('main').evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  const { width, height } = (await seat(story(page), 'D6').boundingBox())!;
  expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
});

test('asks no address but the one of this site', async ({ page, baseURL }) => {
  const others: string[] = [];
  page.on('request', (request) => /^https?:/.test(request.url()) && !request.url().startsWith(baseURL!) && others.push(request.url()));
  await openStill(page);
  await pick(story(page), 'D6');
  await map(story(page)).getByRole('button', { name: 'Hold' }).click();
  await expect(knows(page)).toContainText('heldyes');
  expect(others).toEqual([]);
});

test('a widget in its frame can not reach the page around it', async ({ page }) => {
  await openStill(page);
  await expect(story(page).locator('iframe')).toHaveAttribute('sandbox', 'allow-scripts');
  const reached = await map(story(page)).locator('main').evaluate(() => {
    try {
      return window.parent.document.title;
    } catch (error) {
      return (error as Error).name;
    }
  });
  expect(reached).toBe('SecurityError');
});
