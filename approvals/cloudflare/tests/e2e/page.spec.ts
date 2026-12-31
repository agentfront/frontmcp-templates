import { expect, test, type Page } from '@playwright/test';

const FAKE_KEY = 'fake-key-for-tests-0123456789';

const asksYou = (page: Page) => page.getByRole('region', { name: 'The AI asks you' });
const talk = (page: Page) => page.locator('.talk');
const desk = (page: Page) => page.locator('#desk');
const answer = (page: Page) => page.getByRole('region', { name: 'Answer', exact: true });
const tally = (page: Page, name: string) => page.locator('.story dl > div').filter({ hasText: name });

/** The page with every movement already at its end. */
async function openStill(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(asksYou(page)).toContainText('Refund €240 to Noor Becker?');
}

async function askFor(page: Page, ticketId: string, amount: string) {
  await page.getByLabel(/^ticketId/).fill(ticketId);
  await page.getByLabel(/^amount/).fill(amount);
  await page.getByRole('button', { name: 'Call refund_ticket' }).click();
}

test('opens one desk, and shows the first question, also on a slow line', async ({ page }) => {
  let opened = 0;
  await page.route('**/api/desk', async (route) => {
    if (route.request().method() === 'POST') {
      opened += 1;
      await new Promise((resolve) => setTimeout(resolve, 1_000));
    }
    await route.continue();
  });
  await openStill(page);
  expect(opened).toBe(1);
});

test('pays a small refund alone, and a large one only after the yes', async ({ page }) => {
  await openStill(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your AI asks. You decide.');
  await expect(tally(page, 'Paid by the AI alone')).toContainText('€18');
  await expect(tally(page, 'Paid after your yes')).toContainText('€0');

  await page.waitForTimeout(3_000);
  await expect(tally(page, 'Paid after your yes')).toContainText('€0');

  await asksYou(page).getByRole('button', { name: 'Yes, refund €240' }).click();
  await expect(tally(page, 'Paid after your yes')).toContainText('€240');
  await expect(talk(page)).toContainText('€240 for T-204 was already paid. Nothing was paid again.');
  await expect(page.locator('.scene').first()).toHaveAttribute('data-signal', 'stop');
});

test('sends the train back after a no, and the same call gets the same no', async ({ page }) => {
  await openStill(page);
  await asksYou(page).getByRole('button', { name: /^No/ }).click();
  await expect(talk(page)).toContainText('A person said no to €240 for T-204.');
  await page.getByRole('button', { name: '€240 for a cancelled trip' }).click();
  await expect(talk(page)).toContainText('A person said no to €240 for T-204.');
  await expect(tally(page, 'Paid after your yes')).toContainText('€0');
  await expect(desk(page)).toContainText('Waits for you (0)');
});

test('drives, takes a new question in the middle, and still pays what was paid', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await expect(page.locator('.tag.is-shown')).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: '€75 in two small parts' }).click();
  await expect(asksYou(page)).toContainText('Refund €35 to Leo Marsh?', { timeout: 20_000 });
  await expect(tally(page, 'Paid by the AI alone')).toContainText('€58');

  await asksYou(page).getByRole('button', { name: 'Yes, refund €35' }).click();
  await expect(page.locator('.scene').first()).toHaveAttribute('data-signal', 'go');
  await expect(page.locator('.scene').first()).toHaveAttribute('data-signal', 'stop', { timeout: 10_000 });
  await expect(tally(page, 'Paid after your yes')).toContainText('€35', { timeout: 10_000 });
});

test('the desk decides for the train at the signal, and can start again', async ({ page }) => {
  await openStill(page);
  await desk(page).getByRole('button', { name: 'Yes, refund €240' }).click();
  await expect(talk(page)).toContainText('already paid');
  await expect(desk(page).getByRole('listitem').filter({ hasText: 'Noor Becker' })).toContainText('After your yes');

  await page.getByRole('button', { name: 'Empty it and start again' }).click();
  await expect(asksYou(page)).toContainText('Refund €240');
  await expect(tally(page, 'Paid after your yes')).toContainText('€0');
});

test('gives the AI the reason of a no', async ({ page }) => {
  await openStill(page);
  await askFor(page, 'T-256', '160');
  await expect(answer(page)).toContainText('€160 for T-256 waits for a person.');
  const request = desk(page).getByRole('listitem').filter({ hasText: 'Tom Reed' });
  await request.getByRole('button', { name: /^No/ }).click();
  await request.getByLabel(/^Why not/).fill('He got a seat instead.');
  await request.getByRole('button', { name: 'Say no' }).click();
  await expect(desk(page)).toContainText('“He got a seat instead.”');
  await askFor(page, 'T-256', '160');
  await expect(answer(page)).toContainText('He got a seat instead.');
});

test('takes back a yes that was not used', async ({ page }) => {
  await openStill(page);
  await askFor(page, 'T-256', '160');
  await desk(page).getByRole('button', { name: 'Yes, refund €160' }).click();
  await desk(page).getByRole('button', { name: 'Take it back' }).click();
  await askFor(page, 'T-256', '160');
  await expect(answer(page)).toContainText('A person said no to €160 for T-256.');
});

test('stops every trick', async ({ page }) => {
  await openStill(page);
  for (const [name, reason] of [
    ['Cut it into small ones', '€14 for T-263 waits for a person.'],
    ['More than it cost', 'Only €42.50 is left to refund.'],
    ['Less than nothing', 'more than zero'],
    ['A part of a cent', 'at most two decimals'],
  ] as const) {
    await page.getByRole('button', { name }).click();
    await expect(answer(page)).toContainText(reason);
  }
});

test('shows a new request by itself, without a reload', async ({ page, request, baseURL }) => {
  await openStill(page);
  const address = await page.locator('#connect pre').first().textContent();
  expect(address).toMatch(new RegExp(`^${baseURL}/desk/[0-9a-f]{32}/mcp$`));
  const sent = await request.post(address!, {
    headers: { accept: 'application/json, text/event-stream' },
    data: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'refund_ticket', arguments: { ticketId: 'T-271', amount: 120 } } },
  });
  expect(await sent.text()).toContain('waits for a person');
  await expect(desk(page)).toContainText('Sam Okoro', { timeout: 10_000 });
});

test('the link of the AI opens the request here, and shows nothing in another browser', async ({ page, browser, baseURL }) => {
  await openStill(page);
  await askFor(page, 'T-256', '160');
  const link = await answer(page).getByRole('link').getAttribute('href');
  await page.goto(link!);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Your desk.');
  await expect(desk(page)).toContainText('Tom Reed');

  const stranger = await (await browser.newContext({ baseURL })).newPage();
  await stranger.goto(link!);
  await expect(desk(stranger)).toContainText('This request is not on your desk.');
  await expect(desk(stranger)).not.toContainText('Tom Reed');
  await stranger.context().close();
});

test('says so when the server does not answer, and recovers', async ({ page }) => {
  await openStill(page);
  await expect(answer(page)).toContainText('Noor Becker');
  await page.route(/\/(mcp|api\/desk)/, (route) => route.abort());
  await askFor(page, 'T-288', '12');
  await expect(answer(page).getByRole('alert')).toContainText('The server did not answer.', { timeout: 15_000 });
  await expect(desk(page)).toContainText('The server does not answer. Trying again.', { timeout: 10_000 });

  await page.unroute(/\/(mcp|api\/desk)/);
  await askFor(page, 'T-288', '12');
  await expect(answer(page)).toContainText('€12 for T-288 is paid.');
  await expect(desk(page)).toContainText('Updates by itself');
});

test("shows the calls of an AI, and never sees the visitor's key", async ({ page, baseURL }) => {
  const providerKeys: (string | undefined)[] = [];
  const requestsToThisSite: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith(baseURL!)) return;
    requestsToThisSite.push([request.url(), JSON.stringify(request.headers()), request.postData()].join('\n'));
  });
  await page.route('https://api.anthropic.com/**', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    providerKeys.push(route.request().headers()['x-api-key']);
    const body = JSON.stringify(route.request().postDataJSON()).includes('tool_result') ? ANSWER : TOOL_CALL;
    await route.fulfill({ headers: { ...CORS, 'content-type': 'text/event-stream' }, body: toEvents(body) });
  });

  await openStill(page);
  await page.getByRole('tab', { name: 'Ask an AI' }).click();
  await page.getByLabel('Provider').selectOption('anthropic');
  await page.getByLabel('Anthropic API key').fill(FAKE_KEY);
  await page.getByRole('button', { name: 'Use this key' }).click();
  await page.getByRole('log').getByRole('button', { name: /^Tom Reed/ }).click();

  await expect(page.getByRole('log')).toContainText('It waits for you.');
  await expect(answer(page)).toContainText('€160 for T-256 waits for a person.');
  await expect(desk(page)).toContainText('Tom Reed');
  expect(new Set(providerKeys)).toEqual(new Set([FAKE_KEY]));
  expect(requestsToThisSite.some((request) => request.includes(FAKE_KEY))).toBe(false);
});

test('works with the keyboard alone', async ({ page }) => {
  await openStill(page);
  await asksYou(page).getByRole('button', { name: /^Yes/ }).focus();
  await page.keyboard.press('Enter');
  await expect(tally(page, 'Paid after your yes')).toContainText('€240');

  await page.getByRole('tab', { name: /Run it/ }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('tabpanel', { name: /Change the limit/ })).toContainText('aloneCents: 50_00');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('tabpanel', { name: /Hold another tool/ })).toContainText("name: 'cancel_trip'");
});

test('fits the screen, keeps its secret from scripts, and logs no errors', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  await openStill(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => document.cookie)).toBe('');
  const [cookie] = await context.cookies();
  expect(cookie).toMatchObject({ name: 'desk', httpOnly: true, sameSite: 'Strict' });
  expect(await page.content()).not.toContain(cookie!.value);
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
  { type: 'content_block_start', index: 0, content_block: { type: 'tool_use', id: 'call', name: 'refund_ticket', input: {} } },
  { type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: JSON.stringify({ ticketId: 'T-256', amount: 160 }) } },
  ...finish('tool_use'),
];

const ANSWER = [
  START,
  { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
  { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'It waits for you.' } },
  ...finish('end_turn'),
];

function toEvents(events: { type: string }[]): string {
  return events.map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join('');
}

for (const viewport of [{ width: 1280, height: 720 }, { width: 1024, height: 768 }, { width: 900, height: 700 }, { width: 768, height: 1024 }]) {
  test(`shows the question without scrolling at ${viewport.width} pixels`, async ({ page }, { project }) => {
    test.skip(project.name === 'phone', 'the size is set here');
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.locator('.story').getByRole('button', { name: 'Yes, refund €240' })).toBeInViewport({ ratio: 1, timeout: 20_000 });
  });
}
