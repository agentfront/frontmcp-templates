import { expect, test, type Page } from '@playwright/test';

const FAKE_KEY = 'fake-key-for-tests-0123456789';

const widget = (page: Page) => page.frameLocator('iframe[aria-label="Widget of find_free_rooms"]').frameLocator('iframe');

const answer = (page: Page) => page.getByRole('region', { name: 'Answer' });

const told = (page: Page) => page.locator('[aria-live="polite"]').first();

test('tells the story with a real answer, and lights the free rooms', async ({ page }) => {
  await page.goto('/');
  await expect(told(page)).toHaveText('Any room on Friday? Yes: Attic, Garden or Tower, from €90.', { timeout: 15_000 });
  await expect(page.locator('.scene')).toHaveAttribute('data-lit', 'attic garden tower');
});

test('a tick moves the crate and the file, and never what the server serves', async ({ page }) => {
  await page.goto('/');
  await expect(told(page)).toContainText('Yes:', { timeout: 15_000 });
  const calls: string[] = [];
  page.on('request', (request) => request.url().endsWith('/mcp') && calls.push(request.postData() ?? ''));

  await page.getByRole('checkbox', { name: /Cancel a booking/ }).check();
  await expect(told(page)).toHaveText('Cancel booking B-204 This demo keeps that one locked. Yours could do it.', { timeout: 15_000 });
  await expect(page.locator('.scene')).toHaveAttribute('data-tools', '0 1 2 3');
  await expect(page.locator('#chosen')).toContainText("cancelBooking: { name: 'cancel_booking' }");
  expect(calls.join()).not.toContain('cancel');

  await page.getByRole('checkbox', { name: /Find free rooms/ }).uncheck();
  await expect(told(page)).toHaveText('Any room on Friday? I have no tool for that.', { timeout: 15_000 });
  await expect(page.locator('.scene')).toHaveAttribute('data-tools', '1 2 3');
  await expect(page.locator('#chosen')).not.toContainText('findFreeRooms');
  await expect(page.getByRole('button', { name: /^find_free_rooms/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^cancel/ })).toHaveCount(0);
});

test('says so in the story when the server does not answer', async ({ page }) => {
  await page.route('**/mcp', (route) => route.abort());
  await page.goto('/');
  await expect(told(page)).toContainText('The API did not answer.', { timeout: 15_000 });
});

test('opens on a real answer, and calls a tool', async ({ page }) => {
  await page.goto('/');
  await expect(widget(page).getByText('3 rooms are free on Friday')).toBeVisible();

  await page.getByLabel(/^night/).selectOption('Saturday');
  await page.getByRole('button', { name: 'Call find_free_rooms' }).click();
  await expect(widget(page).getByText('No rooms are free on Saturday')).toBeVisible();

  await page.getByRole('tab', { name: 'JSON' }).click();
  await expect(page.getByRole('tabpanel', { name: 'JSON' })).toContainText('"night": "Saturday"');
});

test("shows the API's error, and an answer without a widget", async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^get_booking/ }).click();
  await page.getByLabel(/^bookingId/).fill('B-999');
  await page.getByRole('button', { name: 'Call get_booking' }).click();
  await expect(answer(page).getByRole('alert')).toContainText('Not found');

  await page.getByRole('button', { name: 'Call with B-204' }).click();
  await expect(page.getByRole('tabpanel', { name: 'Widget' })).toContainText('Maya');
});

test('says so when the server does not answer, and recovers', async ({ page }) => {
  await page.goto('/');
  await expect(widget(page).getByText('3 rooms are free on Friday')).toBeVisible();
  await page.route('**/mcp', (route) => route.abort());
  await page.getByRole('button', { name: 'Call find_free_rooms' }).click();
  await expect(answer(page).getByRole('alert')).toContainText('The server did not answer.', { timeout: 15_000 });

  await page.unroute('**/mcp');
  await page.getByRole('button', { name: 'Call find_free_rooms' }).click();
  await expect(widget(page).getByText('3 rooms are free on Friday')).toBeVisible();
});

test("sends a visitor's own key to the provider, and never to this site", async ({ page, baseURL }) => {
  const providerKeys: (string | undefined)[] = [];
  const requestsToThisSite: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith(baseURL!)) return;
    requestsToThisSite.push([request.url(), JSON.stringify(request.headers()), request.postData()].join('\n'));
  });
  await page.route('https://api.anthropic.com/**', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    providerKeys.push(route.request().headers()['x-api-key']);
    const body = route.request().postData()!.includes('tool_result') ? ANSWER : TOOL_CALL;
    await route.fulfill({ headers: { ...CORS, 'content-type': 'text/event-stream' }, body: toEvents(body) });
  });

  await page.goto('/');
  await page.getByRole('tab', { name: 'Ask an AI' }).click();
  await page.getByLabel('Provider').selectOption('anthropic');
  await page.getByLabel('Anthropic API key').fill(FAKE_KEY);
  await page.getByRole('button', { name: 'Use this key' }).click();
  await page.getByRole('button', { name: 'Any room on Friday?' }).click();

  await expect(page.getByRole('log')).toContainText('Three rooms are free.');
  await expect(page.getByRole('heading', { name: 'find_free_rooms(night: "Tuesday")' })).toBeVisible();
  await expect(widget(page).getByRole('heading', { name: '3 rooms are free on Tuesday' })).toBeVisible();

  expect(providerKeys).toEqual([FAKE_KEY, FAKE_KEY]);
  expect(requestsToThisSite.length).toBeGreaterThan(3);
  expect(requestsToThisSite.filter((request) => request.includes(FAKE_KEY))).toEqual([]);
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]))).not.toContain(FAKE_KEY);
});

test('shows the operation behind a tool, and teaches the next steps', async ({ page, context, isMobile }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'OpenAPI', exact: true }).click();
  await expect(page.getByRole('tabpanel', { name: 'OpenAPI', exact: true })).toContainText('"operationId": "findFreeRooms"');

  await page.getByRole('tab', { name: /Add a tool of your own/ }).click();
  const step = page.getByRole('tabpanel', { name: /Add a tool of your own/ });
  await expect(step).toContainText("name: 'places_nearby'");
  if (!isMobile) {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await step.getByRole('button', { name: 'Copy mcp/tools/places-nearby.ts' }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('export class PlacesNearbyTool');
  }

  await page.getByRole('tab', { name: /Add a tool of your own/ }).focus();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('tabpanel', { name: /Add the key/ })).toContainText('staticAuth');
});

test('answers AI apps on an older MCP version', async ({ request }) => {
  const params = { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'older-app', version: '1.0.0' } };
  const response = await request.post('/mcp', {
    headers: { accept: 'application/json, text/event-stream' },
    data: { jsonrpc: '2.0', id: 1, method: 'initialize', params },
  });
  expect(response.status()).toBe(200);
  expect(await response.text()).toContain('serverInfo');
});

test('works with the keyboard alone', async ({ page }) => {
  await page.goto('/');
  // Only the running page shows this, and before it runs no key does anything
  await expect(widget(page).getByText('3 rooms are free on Friday')).toBeVisible();
  await page.getByRole('checkbox', { name: /Book a room/ }).focus();
  await page.keyboard.press('Space');
  await expect(page.locator('#chosen')).toContainText('createBooking');

  await page.getByRole('tab', { name: 'Call a tool' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Ask an AI' })).toBeFocused();
  await expect(page.getByLabel('Provider')).toBeVisible();
});

test('fits the screen and logs no errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(widget(page).getByText('3 rooms are free on Friday')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };

const START = { type: 'message_start', message: { id: 'message', type: 'message', role: 'assistant', model: 'test', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } };
const finish = (reason: string) => [
  { type: 'content_block_stop', index: 0 },
  { type: 'message_delta', delta: { stop_reason: reason, stop_sequence: null }, usage: { output_tokens: 1 } },
  { type: 'message_stop' },
];

const TOOL_CALL = [
  START,
  { type: 'content_block_start', index: 0, content_block: { type: 'tool_use', id: 'call', name: 'find_free_rooms', input: {} } },
  { type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: '{"night":"Tuesday"}' } },
  ...finish('tool_use'),
];

const ANSWER = [
  START,
  { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
  { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Three rooms are free.' } },
  ...finish('end_turn'),
];

function toEvents(events: { type: string }[]): string {
  return events.map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join('');
}
