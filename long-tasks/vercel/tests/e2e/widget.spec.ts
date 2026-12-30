import { expect, type Page } from '@playwright/test';

import { callTool, now, openAndStart, openChat, print, story, test, waitForClouds, widget } from '../helpers/observatory-page';

const inChat = (page: Page) => widget(story(page));
const progress = (page: Page) => inChat(page).getByRole('progressbar', { name: 'Exposures' });

/** Counts how often the widget asks. The page asks by itself, with the exposures that it has. */
async function closeThePage(page: Page) {
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

test('gets clearer by itself, asks, and takes the answer', async ({ page }) => {
  test.setTimeout(90_000);
  await openAndStart(page);
  await openChat(page);
  await expect(inChat(page).getByRole('status')).toHaveText('It gets clearer by itself. You can close this chat.');
  await expect(inChat(page).getByRole('img')).toHaveAttribute('alt', /^Whirlpool Galaxy after \d of 12 exposures$/);
  await expect(inChat(page).getByRole('status')).toHaveText('Clouds came. Wait for a clear sky, or stop with what is there?', { timeout: 45_000 });
  await expect(progress(page)).toHaveAttribute('aria-valuenow', '7');
  await inChat(page).getByRole('button', { name: 'Stop with 7' }).click();
  await expect(inChat(page).getByRole('status')).toHaveText('Your picture is ready.', { timeout: 10_000 });
  await expect(inChat(page).getByRole('button', { name: /Wait|Stop|Cancel/ })).toHaveCount(0);
  await expect(now(page)).toContainText('You come back');
});

test('tells a screen reader about a new state, and not about every exposure', async ({ page }) => {
  await openAndStart(page);
  await openChat(page);
  await inChat(page).getByRole('status').evaluate((element) => {
    const counted = window as unknown as { changes: number };
    counted.changes = 0;
    new MutationObserver(() => (counted.changes += 1)).observe(element, { childList: true, characterData: true, subtree: true });
  });
  await expect.poll(async () => Number(await progress(page).getAttribute('aria-valuenow')), { timeout: 20_000 }).toBeGreaterThanOrEqual(5);
  expect(await inChat(page).getByRole('status').evaluate(() => (window as unknown as { changes: number }).changes)).toBe(0);
});

test('shows the newest picture when a chat opens it again with its old answer', async ({ page, request }) => {
  await openAndStart(page);
  await openChat(page);
  const pictureId = await page.evaluate(() => JSON.parse(localStorage.getItem('long-tasks:picture')!).pictureId as string);
  const old = await callTool(request, 'get_picture', { pictureId });
  expect(old.structuredContent.status).toBe('working');
  await expect(print(page)).toContainText('4 of 12', { timeout: 20_000 });
  await callTool(request, 'cancel_picture', { pictureId });
  await story(page).getByRole('button', { name: 'Close the chat' }).click();

  // The app has nothing but the answer from back then
  await page.route('**/mcp', async (route) => {
    const { id, params } = route.request().postDataJSON();
    if (params?.name !== 'get_picture') return route.fallback();
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ jsonrpc: '2.0', id, result: old }) });
  });
  await story(page).getByRole('button', { name: /^Ask/ }).click();
  await expect(inChat(page).getByRole('status')).toHaveText('Cancelled. This is what was there.', { timeout: 10_000 });
  await expect(inChat(page).getByRole('img')).toHaveAttribute('alt', /after [4-9] of 12/);
});

test('stops asking when the work is over, and when nobody looks', async ({ page }) => {
  await openAndStart(page);
  await openChat(page);
  let asked = 0;
  page.on('request', (request) => (request.postData()?.includes('watch_picture') ? (asked += 1) : 0));
  await closeThePage(page);
  await inChat(page).locator('main').evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(1_500);
  asked = 0;
  await page.waitForTimeout(5_000);
  expect(asked).toBe(0);
  await inChat(page).locator('main').evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(() => asked, { timeout: 8_000 }).toBeGreaterThan(0);

  await inChat(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(inChat(page).getByRole('status')).toHaveText('Cancelled. This is what was there.');
  await page.waitForTimeout(1_500);
  asked = 0;
  await page.waitForTimeout(5_000);
  expect(asked).toBe(0);
});

test('gives up on a server that fails again and again, and tries again when asked', async ({ page }) => {
  test.setTimeout(120_000);
  await openAndStart(page);
  await openChat(page);
  await closeThePage(page);
  await page.route('**/mcp', (route) => route.abort());
  await expect(inChat(page).getByRole('status')).toHaveText('The server does not answer. The work may still go on.', { timeout: 60_000 });
  await page.unroute('**/mcp');
  await inChat(page).getByRole('button', { name: 'Try again' }).click();
  await expect(inChat(page).getByRole('status')).not.toHaveText(/does not answer/, { timeout: 10_000 });
});

test('says so when a press did not reach the server', async ({ page }) => {
  await openAndStart(page);
  await openChat(page);
  await page.route('**/mcp', (route) => (route.request().postData()?.includes('cancel_picture') ? route.abort() : route.fallback()));
  await inChat(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(inChat(page).getByRole('alert')).toHaveText('That did not reach the server. Please try again.');
  await page.unroute('**/mcp');
  await inChat(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(inChat(page).getByRole('status')).toHaveText('Cancelled. This is what was there.');
  await expect(inChat(page).getByRole('alert')).toHaveCount(0);
});

test('works with the keyboard alone, and on the whole screen', async ({ page }) => {
  test.setTimeout(90_000);
  await openAndStart(page);
  await openChat(page);
  await inChat(page).getByRole('button', { name: 'Larger picture' }).focus();
  await page.keyboard.press('Enter');
  const frame = story(page).locator('iframe');
  await expect.poll(async () => (await frame.boundingBox())!.width).toBeGreaterThanOrEqual(page.viewportSize()!.width - 20);
  const { bottom, height } = await inChat(page).locator('main').evaluate((element) => ({ bottom: element.getBoundingClientRect().bottom, height: window.innerHeight }));
  expect(bottom).toBeLessThanOrEqual(height);
  await story(page).getByRole('button', { name: 'Back to the chat' }).focus();
  await page.keyboard.press('Escape');
  await expect(inChat(page).getByRole('button', { name: 'Larger picture' })).toBeVisible();

  await waitForClouds(page);
  await inChat(page).getByRole('button', { name: 'Wait' }).focus();
  await page.keyboard.press('Tab');
  await expect(inChat(page).getByRole('button', { name: 'Stop with 7' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(inChat(page).getByRole('status')).toHaveText('Your picture is ready.', { timeout: 10_000 });
});

test('follows the colors of the chat', async ({ page }) => {
  const background = () => inChat(page).locator('body').evaluate((body) => getComputedStyle(body).backgroundColor);
  await page.emulateMedia({ colorScheme: 'light' });
  await openAndStart(page);
  await openChat(page);
  const light = await background();
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await expect.poll(background).not.toBe(light);
});

test('fits a chat that is 320 pixels wide, with buttons for a finger', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openAndStart(page);
  await openChat(page);
  await waitForClouds(page);
  expect(await inChat(page).locator('main').evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  for (const name of ['Wait', 'Stop with 7']) expect((await inChat(page).getByRole('button', { name }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

test('asks no address but the one of this site, and can not reach the page around it', async ({ page, baseURL }) => {
  const others: string[] = [];
  page.on('request', (request) => /^https?:/.test(request.url()) && !request.url().startsWith(baseURL!) && others.push(request.url()));
  await openAndStart(page);
  await openChat(page);
  const reached = await inChat(page).locator('main').evaluate(() => {
    try {
      return window.parent.document.title;
    } catch (error) {
      return (error as Error).name;
    }
  });
  expect(reached).toBe('SecurityError');
  expect(others).toEqual([]);
});
