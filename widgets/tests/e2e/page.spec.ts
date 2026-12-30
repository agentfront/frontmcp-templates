import { expect } from '@playwright/test';

import { collectErrors, compare, knows, map, openStill, pick, seat, story, test, tricks, workbench } from '../helpers/theater-page';

test('tells the story: words first, then a page', async ({ page }) => {
  await page.goto('/');
  await expect(story(page)).toContainText('These 29 seats are free: A3, A9, B5', { timeout: 15_000 });
  await expect(seat(story(page), 'D6')).toBeVisible({ timeout: 15_000 });
  await story(page).getByRole('button', { name: 'Sunday' }).click();
  await expect(story(page)).toContainText('These 58 seats are free', { timeout: 15_000 });
  await expect(map(story(page)).getByRole('heading', { name: 'Hamlet' })).toBeVisible({ timeout: 15_000 });
});

test('asks again for better seats, and the person still holds them', async ({ page }) => {
  await openStill(page);
  await pick(story(page), 'G1');
  await pick(story(page), 'G2');
  await expect(knows(page)).toContainText('G1, G2');
  await story(page).getByRole('button', { name: 'Can we sit closer to the aisle?' }).click();
  await expect(knows(page)).toContainText('D6, D7', { timeout: 15_000 });
  await expect(knows(page)).toContainText('heldno');
});

test('says so when the server does not answer', async ({ page }) => {
  await openStill(page);
  await page.route('**/mcp', (route) => route.abort());
  await pick(story(page), 'D6');
  await map(story(page)).getByRole('button', { name: 'Hold' }).click();
  await expect(map(story(page)).getByRole('status')).toHaveText(/did not answer|Failed|failed/, { timeout: 15_000 });
  await story(page).getByRole('button', { name: 'Saturday' }).click();
  await expect(story(page).getByRole('alert')).toBeVisible({ timeout: 15_000 });
  await page.unroute('**/mcp');
  await story(page).getByRole('button', { name: 'Saturday' }).click();
  await expect(map(story(page)).getByRole('heading', { name: 'A Midsummer Night’s Dream' })).toBeVisible({ timeout: 15_000 });
});

test('shows one answer in two apps', async ({ page }) => {
  await openStill(page);
  await compare(page).scrollIntoViewIfNeeded();
  const words = compare(page).getByRole('region', { name: 'An app without widgets' });
  const shown = compare(page).getByRole('region', { name: 'An app with widgets' });
  await expect(words).toContainText('All 29 free seats, written out');
  await expect(words).toContainText('Best for 4 together: H2, H3, H4, and H5');
  await expect(words.getByRole('listitem')).toHaveText(['find_shows', 'show_seats']);
  await expect(seat(shown, 'H2')).toBeVisible();
  await expect(shown.getByRole('listitem')).toHaveCount(4);
  await expect(shown.getByRole('listitem').filter({ hasText: 'only for the page' })).toHaveCount(2);
});

test('stops every trick, and shows what the server said', async ({ page }) => {
  await openStill(page);
  await tricks(page).getByRole('button', { name: 'Try all of them' }).click();
  await expect(tricks(page)).toContainText('7 of 7 stopped', { timeout: 20_000 });
  await tricks(page).getByRole('button', { name: /^Pay one euro/ }).click();
  await expect(tricks(page)).toContainText('Unknown arguments: ');
  await tricks(page).getByRole('button', { name: /^Write HTML/ }).click();
  await expect(tricks(page)).toContainText('not in this hall');
  expect(await tricks(page).locator('b').count()).toBe(0);
  await tricks(page).getByRole('button', { name: /^Two people/ }).click();
  await expect(tricks(page)).toContainText('H1 is taken.');
  await expect(tricks(page)).toContainText('H1 for Hamlet, €24.');
});

test('calls a tool, and shows the page, the text and the code', async ({ page }) => {
  await openStill(page);
  await workbench(page).scrollIntoViewIfNeeded();
  await expect(map(workbench(page)).getByRole('heading', { name: 'A Midsummer Night’s Dream' })).toBeVisible();
  await workbench(page).getByLabel(/^showId/).selectOption('hamlet');
  await workbench(page).getByLabel(/^mark/).selectOption('stage');
  await workbench(page).getByRole('button', { name: 'Call show_seats' }).click();
  await expect(map(workbench(page)).getByRole('heading', { name: 'Hamlet' })).toBeVisible();
  await expect(workbench(page).getByRole('region', { name: 'What the model knows from the page' })).toContainText(/pickedA\d+, A\d+/);
  await workbench(page).getByRole('tab', { name: 'The model reads' }).click();
  await expect(workbench(page).getByRole('tabpanel', { name: 'The model reads' })).toContainText('58 of 80 seats are free');
  await workbench(page).getByRole('tab', { name: 'Code' }).click();
  await expect(workbench(page).getByRole('tabpanel', { name: 'Code' })).toContainText("name: 'show_seats'");

  await workbench(page).getByRole('button', { name: /^find_shows/ }).click();
  await workbench(page).getByRole('button', { name: 'Call find_shows' }).click();
  await workbench(page).getByRole('tab', { name: 'You see' }).click();
  await expect(workbench(page).getByRole('tabpanel', { name: 'You see' })).toContainText('This tool has no page');
});

test('teaches the next steps with the code that runs', async ({ page, context, isMobile }) => {
  await openStill(page);
  const build = page.locator('#build');
  await build.getByRole('tab', { name: /Add a widget of your own/ }).click();
  const step = build.getByRole('tabpanel', { name: /Add a widget of your own/ });
  await expect(step).toContainText("name: 'show_poster'");
  if (!isMobile) {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await step.getByRole('button', { name: 'Copy mcp/widgets/poster.widget.tsx' }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('PosterWidget');
  }
  await build.getByRole('tab', { name: /Add a widget of your own/ }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(build.getByRole('tabpanel', { name: /Add plugins and adapters/ })).toContainText('@frontmcp/adapter-openapi');
  await expect(build.getByRole('link', { name: /Cache/ })).toHaveAttribute('href', 'https://frontmcp.dev/reference/plugins/cache');
});

test('gives every visitor a hall of their own, and AI apps the main one', async ({ page, browser }) => {
  await openStill(page);
  await pick(story(page), 'D6');
  await map(story(page)).getByRole('button', { name: 'Hold' }).click();
  await expect(knows(page)).toContainText('heldyes');
  const other = await browser.newPage();
  await openStill(other);
  await expect(seat(story(other), 'D6')).toHaveAccessibleName('D6, €34, at the aisle');
  await other.close();
});

test('fits the screen from 320 to 1440 pixels, and logs no errors', async ({ page }) => {
  const errors = collectErrors(page);
  await openStill(page);
  await workbench(page).scrollIntoViewIfNeeded();
  await expect(map(workbench(page)).getByRole('grid')).toBeVisible();
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), { message: `at ${width}` }).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});

test('answers AI apps on an older MCP version', async ({ request }) => {
  const params = { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'older-app', version: '1.0.0' } };
  const response = await request.post('/mcp', { headers: { accept: 'application/json, text/event-stream' }, data: { jsonrpc: '2.0', id: 1, method: 'initialize', params } });
  expect(response.status()).toBe(200);
  expect(await response.text()).toContain('serverInfo');
});
