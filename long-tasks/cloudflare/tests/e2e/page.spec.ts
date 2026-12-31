import { expect } from '@playwright/test';

import { collectErrors, log, now, openAndStart, print, story, test, waitForClouds, workbench } from '../helpers/observatory-page';

test('one press, and the picture gets clearer while the chat is closed', async ({ page }) => {
  await page.goto('/');
  await story(page).getByRole('button', { name: 'Take a picture' }).click();
  const image = print(page).getByRole('img');
  await expect(image.last()).toHaveAttribute('alt', 'Whirlpool Galaxy after 1 of 12 exposures', { timeout: 5_000 });
  const first = await image.last().getAttribute('src');
  await expect(story(page)).toContainText('The chat is closed', { timeout: 5_000 });
  await expect(print(page)).toContainText('3 of 12', { timeout: 10_000 });
  expect(await image.last().getAttribute('src')).not.toBe(first);
});

test('asks when clouds come, and is ready after the answer', async ({ page }) => {
  test.setTimeout(90_000);
  await openAndStart(page);
  await waitForClouds(page);
  await expect(print(page)).toContainText('7 of 12');
  await now(page).getByRole('button', { name: 'Wait' }).click();
  await expect(now(page)).toContainText('You come back', { timeout: 30_000 });
  await expect(print(page)).toContainText('12 of 12');
  await now(page).getByRole('button', { name: 'Take another one' }).click();
  await expect(story(page).getByRole('button', { name: 'Take a picture' })).toBeVisible();
});

test('goes on after a reload, and a second tab shows the same', async ({ page, context }) => {
  await openAndStart(page);
  await expect(print(page)).toContainText('2 of 12', { timeout: 10_000 });
  await page.reload();
  await expect(print(page)).toContainText(/[2-9] of 12/, { timeout: 5_000 });
  await expect(story(page)).toContainText('The chat is closed');
  const other = await context.newPage();
  await other.goto('/');
  await expect(print(other)).toContainText('Whirlpool Galaxy', { timeout: 5_000 });
  await expect(print(other).getByRole('img').last()).toBeVisible();
  await other.close();
});

test('shows a step that failed, its second attempt, and nothing repeated', async ({ page }) => {
  await page.goto('/');
  // Before the page runs, a click does nothing
  await expect(async () => {
    await log(page).getByRole('button', { name: 'Make a step fail' }).click({ timeout: 1_000 });
    await expect(log(page).getByRole('button', { name: 'Cancel it' })).toBeVisible({ timeout: 5_000 });
  }).toPass();
  const steps = log(page).getByRole('listitem').filter({ hasText: /^\d:\d\d/ });
  await expect(steps.nth(3)).toContainText('Done', { timeout: 20_000 });
  await expect(steps.nth(2)).toContainText(/Exposure 3attempt 1.*Failed/);
  await expect(steps.nth(3)).toContainText('Exposure 3attempt 2');
  await expect(steps.filter({ hasText: 'Exposure 1' })).toHaveCount(1);
  await log(page).getByRole('button', { name: 'Cancel it' }).click();
  await expect(log(page)).toContainText('The picture was cancelled.');
});

test('says so when the server does not answer, and goes on when it is back', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await page.route('**/mcp', (route) => route.abort());
  await story(page).getByRole('button', { name: 'Take a picture' }).click();
  await expect(story(page).getByRole('alert')).toContainText('did not answer');
  await page.unroute('**/mcp');
  await story(page).getByRole('button', { name: 'Take a picture' }).click();
  await expect(print(page)).toContainText('1 of 12', { timeout: 10_000 });

  let asked = 0;
  await page.route('**/mcp', (route) => ((asked += 1), route.abort()));
  await expect(now(page).getByRole('alert')).toContainText('does not answer', { timeout: 60_000 });
  const before = asked;
  await page.waitForTimeout(3_000);
  expect(asked).toBe(before);
  await page.unroute('**/mcp');
  await now(page).getByRole('button', { name: 'Try again' }).click();
  await expect(print(page)).toContainText(/([2-9]|1\d) of 12/, { timeout: 10_000 });
});

test('forgets a picture that the server does not know any more', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('long-tasks:picture', JSON.stringify({ pictureId: 'c'.repeat(32), target: 'ring' })));
  await page.reload();
  await expect(story(page).getByRole('button', { name: 'Take a picture' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('long-tasks:picture'))).toBeNull();
});

test('calls the tools by hand, and shows what the model reads', async ({ page }) => {
  await page.goto('/');
  await workbench(page).getByLabel(/^target/).selectOption('ring');
  await workbench(page).getByRole('button', { name: 'Call take_picture' }).click();
  await expect(workbench(page).getByRole('tabpanel', { name: 'You see' })).toContainText('Ring Nebula');
  await workbench(page).getByRole('button', { name: /^get_picture/ }).click();
  await expect(workbench(page).getByLabel(/^pictureId/)).toHaveValue(/^[0-9a-f]{32}$/);
  await workbench(page).getByRole('button', { name: 'Call get_picture' }).click();
  await expect(workbench(page).frameLocator('iframe').getByRole('heading', { name: 'Ring Nebula' })).toBeVisible();
  await workbench(page).getByRole('tab', { name: 'The model reads' }).click();
  await expect(workbench(page).getByRole('tabpanel', { name: 'The model reads' })).toContainText('exposures');
  await workbench(page).getByRole('tab', { name: 'Code' }).click();
  await expect(workbench(page).getByRole('tabpanel', { name: 'Code' })).toContainText("name: 'get_picture'");
});

test('teaches the next steps with the code that runs', async ({ page, context, isMobile }) => {
  await page.goto('/');
  const build = page.locator('#build');
  const name = /Add a long task of your own/;
  await build.getByRole('tab', { name }).click();
  const step = build.getByRole('tabpanel', { name });
  await expect(step).toContainText("name: 'start_report'");
  if (!isMobile) {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await step.getByRole('button', { name: 'Copy workflows/write-report.ts' }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('extends WorkflowEntrypoint');
  }
  await build.getByRole('tab', { name }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(build.getByRole('tabpanel', { name: /Add plugins and adapters/ })).toContainText('@frontmcp/adapter-openapi');
});

test('fits the screen from 320 to 1440 pixels, and logs no errors', async ({ page }) => {
  const errors = collectErrors(page);
  await openAndStart(page);
  await story(page).getByRole('button', { name: 'Ask how it is going' }).click();
  for (const width of [320, 390, 768, 1024, 1240, 1440]) {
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
