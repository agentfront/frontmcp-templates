import { expect, test, type Page } from '@playwright/test';

const FAKE_KEY = 'fake-key-for-tests-0123456789';

const widget = (page: Page) => page.frameLocator('iframe[aria-label="Widget of track_order"]').frameLocator('iframe');

const answer = (page: Page) => page.getByRole('region', { name: 'Answer' });

test('tells the story with real answers', async ({ page }) => {
  await page.goto('/');
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toContainText('Arrives Friday.');

  await page.getByRole('button', { name: 'Linen armchair' }).click();
  await expect(title).toContainText('Late, now Monday.', { timeout: 15_000 });
  await expect(page.locator('.town')).toHaveAttribute('data-at', '1');

  await page.route('**/mcp', (route) => route.abort());
  await page.getByRole('button', { name: 'Wool throw' }).click();
  await expect(title).toContainText('No answer.', { timeout: 15_000 });
});

test('opens on a real answer, and calls a tool', async ({ page }) => {
  await page.goto('/');
  await expect(widget(page).getByText('Arrives Friday')).toBeVisible();

  await page.getByRole('button', { name: 'Call with 1043' }).click();
  await expect(widget(page).getByText('Late, now Monday')).toBeVisible();

  await page.getByRole('tab', { name: 'JSON' }).click();
  await expect(page.getByRole('tabpanel', { name: 'JSON' })).toContainText('"id": "1043"');
});

test('shows the error of a tool, and an answer without a widget', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('id Order number').fill('9999');
  await page.getByRole('button', { name: 'Call track_order' }).click();
  await expect(answer(page).getByRole('alert')).toContainText('There is no order 9999');

  await page.getByRole('button', { name: /^find_orders/ }).click();
  await page.getByLabel(/^late/).selectOption('yes');
  await page.getByRole('button', { name: 'Call find_orders' }).click();
  await expect(page.getByRole('tabpanel', { name: 'Widget' })).toContainText('Ceramic planter');
});

test('says so when the server does not answer, and recovers', async ({ page }) => {
  await page.goto('/');
  await expect(widget(page).getByText('Arrives Friday')).toBeVisible();
  await page.route('**/mcp', (route) => route.abort());
  await page.getByRole('button', { name: 'Call track_order' }).click();
  await expect(answer(page).getByRole('alert')).toContainText('The server did not answer.', { timeout: 15_000 });

  await page.unroute('**/mcp');
  await page.getByRole('button', { name: 'Call track_order' }).click();
  await expect(widget(page).getByText('Arrives Friday')).toBeVisible();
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
  await page.getByRole('button', { name: 'Where is order 1042?' }).click();

  await expect(page.getByRole('log')).toContainText('It is on its way.');
  await expect(page.getByRole('heading', { name: 'track_order(id: "1045")' })).toBeVisible();
  await expect(widget(page).getByRole('heading', { name: 'Delivered' })).toBeVisible();

  expect(providerKeys).toEqual([FAKE_KEY, FAKE_KEY]);
  expect(requestsToThisSite.length).toBeGreaterThan(3);
  expect(requestsToThisSite.filter((request) => request.includes(FAKE_KEY))).toEqual([]);
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]))).not.toContain(FAKE_KEY);
});

test('shows the code of a tool, and teaches the next ones', async ({ page, context, isMobile }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Code', exact: true }).click();
  await expect(page.getByRole('tabpanel', { name: 'Code', exact: true })).toContainText("name: 'track_order'");

  await page.getByRole('tab', { name: /Write your first tool/ }).click();
  const step = page.getByRole('tabpanel', { name: /Write your first tool/ });
  await expect(step).toContainText("name: 'cancel_order'");
  if (!isMobile) {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await step.getByRole('button', { name: 'Copy mcp/tools/cancel-order.ts' }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('export class CancelOrderTool');
  }

  await page.getByRole('tab', { name: /Write your first tool/ }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('tabpanel', { name: /Write your second tool/ })).toContainText("name: 'count_orders'");
  await expect(page.getByRole('link', { name: /Cache/ })).toHaveAttribute('href', 'https://frontmcp.dev/reference/plugins/cache');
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
  await expect(widget(page).getByText('Arrives Friday')).toBeVisible();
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
  await expect(widget(page).getByText('Arrives Friday')).toBeVisible();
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
  { type: 'content_block_start', index: 0, content_block: { type: 'tool_use', id: 'call', name: 'track_order', input: {} } },
  { type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: '{"id":"1045"}' } },
  ...finish('tool_use'),
];

const ANSWER = [
  START,
  { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
  { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'It is on its way.' } },
  ...finish('end_turn'),
];

function toEvents(events: { type: string }[]): string {
  return events.map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join('');
}
