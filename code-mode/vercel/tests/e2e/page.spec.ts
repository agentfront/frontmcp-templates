import { expect, test, type Page } from '@playwright/test';

const FAKE_KEY = 'fake-key-for-tests-0123456789';

const answer = (page: Page) => page.getByRole('region', { name: 'Answer' });
const verdict = (page: Page) => page.locator('.story').getByRole('status');
const costOf = (page: Page, way: string) => page.locator('.story').getByRole('button', { name: way });

test('answers a question both ways, and counts the real calls', async ({ page }) => {
  const calls = { '/mcp': 0, '/plain/mcp': 0 };
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (request.postData()?.includes('tools/call') && pathname in calls) calls[pathname as keyof typeof calls] += 1;
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^\d+ tools\. One script\.$/);
  await expect(verdict(page)).toHaveText(/^19 calls became 3, and the model read [67]\d% less\.$/);
  await expect(costOf(page, 'One by one')).toContainText('19');
  await expect(costOf(page, 'With one script')).toContainText('3');
  await expect(page.locator('.scene')).toHaveAttribute('data-lit', 'F-1 F-6 F-8 F-12');
  expect(calls['/plain/mcp']).toBe(19);
  expect(calls['/mcp']).toBe(3 + 1); // The workbench opens with a script of its own
});

test('piles up what the model reads, one pile for each way', async ({ page }) => {
  const sheetsOf = (way: string) => page.locator(`.pile.${way} > g`).count();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(verdict(page)).toContainText('19 calls became 3');
  const [plain, code] = [await sheetsOf('plain'), await sheetsOf('code')];
  expect(code).toBeGreaterThan(0);
  expect(plain).toBeGreaterThan(code * 2);

  await page.getByRole('button', { name: 'What is this harvest worth?' }).click();
  await expect(verdict(page)).toContainText('18 calls became 3, and the model read');
});

test('flies, and a new question takes over from the one before', async ({ page }) => {
  test.setTimeout(45_000);
  await page.goto('/');
  await expect(page.locator('.trail').nth(2)).toBeAttached({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Is there enough water for tonight?' }).click();
  await expect(verdict(page)).toContainText('24 calls became 3', { timeout: 28_000 });
  await expect(page.locator('.scene')).toHaveAttribute('data-lit', 'tank F-1 F-6 F-8 F-12');
  await expect(page.locator('.story').getByRole('button', { name: 'One by one' })).toContainText('24');
});

test('runs a script, and shows the calls it made on the server', async ({ page }) => {
  await page.goto('/');
  await expect(answer(page)).toContainText('The script made 19 calls on the server.');
  await page.getByRole('tab', { name: 'Calls inside (19)' }).click();
  await expect(page.getByRole('list', { name: 'Calls the script made' })).toContainText('1. get_rain_forecast: success');

  await page.getByLabel('A script, as a model would send it').fill("const { tasks } = await callTool('list_tasks', {});\nreturn tasks.length;");
  await page.getByRole('button', { name: 'Run the script' }).click();
  await page.getByRole('tab', { name: 'Answer' }).click();
  await expect(answer(page)).toContainText('The script made 1 call on the server.');
});

test('stops every script that tries to break out', async ({ page }) => {
  await page.goto('/');
  for (const [name, reason] of [
    ['Never stop', 'Only for-of loops are allowed'],
    ['Use up the server', 'step limit'],
    ['Read the secrets', 'process is disabled'],
    ['Call the internet', 'fetch is disabled'],
    ['Start the water', 'Access denied'],
  ] as const) {
    await page.getByRole('button', { name }).click();
    await expect(answer(page).getByRole('alert')).toContainText(reason);
  }
  await page.getByRole('button', { name: 'Dry fields' }).click();
  await expect(answer(page)).toContainText('Hilltop');
});

test('searches the tools as a model does', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Search' }).click();
  const toolCount = parseInt((await page.getByRole('heading', { level: 1 }).textContent())!);
  await expect(page.getByRole('list', { name: 'Tools of the farm' }).getByRole('listitem')).toHaveCount(toolCount);
  await page.getByLabel('What the model looks for').fill('honey or milk or fuel');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(answer(page)).toContainText('get_fuel_level');
});

test('says so when the server does not answer, and recovers', async ({ page }) => {
  await page.goto('/');
  await expect(answer(page)).toContainText('Hilltop');
  await page.route('**/mcp', (route) => route.abort());
  await page.getByRole('button', { name: 'Run the script' }).click();
  await expect(answer(page).getByRole('alert')).toContainText('The server did not answer.', { timeout: 15_000 });

  await page.unroute('**/mcp');
  await page.getByRole('button', { name: 'Run the script' }).click();
  await expect(answer(page)).toContainText('Hilltop');
});

test("shows the script an AI wrote, and never sees the visitor's key", async ({ page, baseURL }) => {
  const providerKeys: (string | undefined)[] = [];
  const toolNames = new Set<string>();
  const requestsToThisSite: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith(baseURL!)) return;
    requestsToThisSite.push([request.url(), JSON.stringify(request.headers()), request.postData()].join('\n'));
  });
  await page.route('https://api.anthropic.com/**', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    providerKeys.push(route.request().headers()['x-api-key']);
    const sent = route.request().postDataJSON() as { tools: { name: string }[] };
    for (const { name } of sent.tools) toolNames.add(name);
    const body = JSON.stringify(sent).includes('tool_result') ? ANSWER : TOOL_CALL;
    await route.fulfill({ headers: { ...CORS, 'content-type': 'text/event-stream' }, body: toEvents(body) });
  });

  await page.goto('/');
  await page.getByRole('tab', { name: 'Ask an AI' }).click();
  await page.getByLabel('Provider').selectOption('anthropic');
  await page.getByLabel('Anthropic API key').fill(FAKE_KEY);
  await page.getByRole('button', { name: 'Use this key' }).click();
  await page.getByRole('log').getByRole('button', { name: 'Which fields need water tonight?' }).click();

  await expect(page.getByRole('log')).toContainText('Two pumps, one of them running.');
  await answer(page).getByRole('tab', { name: 'Script' }).click();
  await expect(answer(page)).toContainText("callTool('list_pumps', {})");
  expect(new Set(providerKeys)).toEqual(new Set([FAKE_KEY]));
  for (const name of toolNames) expect(name).toMatch(/^[a-zA-Z0-9_-]{1,64}$/);
  expect(requestsToThisSite.some((request) => request.includes(FAKE_KEY))).toBe(false);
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
  await expect(answer(page)).toContainText('The script made 19 calls on the server.');
  await page.getByRole('tab', { name: /Run it/ }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('tabpanel', { name: /Add a tool/ })).toContainText("name: 'count_hives'");
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('tabpanel', { name: /Set the limits/ })).toContainText("runtime: 'interpreter'");
});

test('fits the screen and logs no errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(answer(page)).toContainText('Hilltop');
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
  { type: 'content_block_start', index: 0, content_block: { type: 'tool_use', id: 'call', name: 'codecall_execute', input: {} } },
  { type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: JSON.stringify({ script: "return await callTool('list_pumps', {});" }) } },
  ...finish('tool_use'),
];

const ANSWER = [
  START,
  { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
  { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Two pumps, one of them running.' } },
  ...finish('end_turn'),
];

function toEvents(events: { type: string }[]): string {
  return events.map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join('');
}
