import { expect, test, type Page } from '@playwright/test';

import { bread, open, workbench } from '../helpers/bakery-page';

async function bakeOne(page: Page) {
  const tools = workbench(page);
  await open(page);
  for (const name of ['mix_dough', 'bake']) {
    await tools.getByRole('button', { name: new RegExp(`^${name}`) }).click();
    await tools.getByRole('button', { name: `Call ${name}` }).click();
    await expect(tools.getByRole('heading', { name: new RegExp(`^${name}\\(`) })).toBeVisible();
    await expect(tools.getByText('Done', { exact: true })).toBeVisible();
  }
  await expect(bread(tools).getByRole('img')).toBeVisible();
  return bread(tools);
}

test('follows the colors of the chat', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  const shown = await bakeOne(page);
  const background = () => shown.locator('body').evaluate((body) => getComputedStyle(body).backgroundColor);
  const light = await background();
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await expect.poll(background).not.toBe(light);
});

test('fits a chat of 320 pixels, and is as high as its content', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const shown = await bakeOne(page);
  const overflow = () => shown.locator('main').evaluate(() => [document.documentElement.scrollWidth - window.innerWidth, document.documentElement.scrollHeight - window.innerHeight]);
  await expect.poll(overflow).toEqual([0, 0]);
});

test('asks no other address, and can not reach the page around it', async ({ page, baseURL }) => {
  const others: string[] = [];
  page.on('request', (request) => /^https?:/.test(request.url()) && !request.url().startsWith(baseURL!) && others.push(request.url()));
  const shown = await bakeOne(page);
  const reached = await shown.locator('main').evaluate(() => {
    try {
      return window.parent.document.title;
    } catch (error) {
      return (error as Error).name;
    }
  });
  expect(reached).toBe('SecurityError');
  expect(others).toEqual([]);
});
