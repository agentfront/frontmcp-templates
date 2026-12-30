import { expect, test, type Page } from '@playwright/test';

import { bread, open, workbench } from '../helpers/bakery-page';

const FAKE_KEY = 'fake-key-for-tests-0123456789';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };

const START = { type: 'message_start', message: { id: 'message', type: 'message', role: 'assistant', model: 'test', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } };
const finish = (reason: string) => [
  { type: 'content_block_stop', index: 0 },
  { type: 'message_delta', delta: { stop_reason: reason, stop_sequence: null }, usage: { output_tokens: 1 } },
  { type: 'message_stop' },
];

const say = (text: string) => [START, { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }, { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } }, ...finish('end_turn')];

const call = (id: number, name: string, input: object) => [
  START,
  { type: 'content_block_start', index: 0, content_block: { type: 'tool_use', id: `call_${id}`, name, input: {} } },
  { type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: JSON.stringify(input) } },
  ...finish('tool_use'),
];

const toEvents = (events: { type: string }[]) => events.map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join('');

interface Turn {
  system?: unknown;
  tools?: { name: string }[];
  messages: { role: string; content: unknown }[];
}

const DOUGH = /\\"dough\\":\\"([\w-]+)\\"/;

/** A made-up model. It opens the rye recipe, mixes, lets it rise and bakes. */
function answerTo({ messages }: Turn) {
  const latest = JSON.stringify(messages.at(-1));
  if (!latest.includes('tool_result')) return call(messages.length, 'open_recipe', { recipe: 'bake-rye-bread' });
  if (latest.includes('# Rye bread')) return call(messages.length, 'mix_dough', { flour: 'rye', waterGrams: 780 });
  if (latest.includes('Out of the oven')) return say('Here is your rye bread. Cut it tomorrow.');
  const dough = DOUGH.exec(latest)![1];
  return latest.includes(' 0 minutes risen') ? call(messages.length, 'rest_dough', { dough, place: 'counter', minutes: 120 }) : call(messages.length, 'bake', { dough, dialCelsius: 205, minutes: 45 });
}

async function chatOnOwnKey(page: Page, answer: (turn: Turn) => object[] | undefined = answerTo) {
  const turns: { key?: string; turn: Turn }[] = [];
  await page.route('https://api.anthropic.com/**', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    const turn = route.request().postDataJSON() as Turn;
    turns.push({ key: route.request().headers()['x-api-key'], turn });
    const events = answer(turn) as { type: string }[] | undefined;
    if (!events) return route.fulfill({ status: 500, headers: CORS, json: { type: 'error', error: { type: 'api_error', message: 'made-up failure' } } });
    return route.fulfill({ headers: { ...CORS, 'content-type': 'text/event-stream' }, body: toEvents(events) });
  });
  await open(page);
  await workbench(page).getByRole('tab', { name: 'Ask an AI' }).click();
  await page.getByLabel('Provider', { exact: true }).selectOption('anthropic');
  await page.getByLabel('Anthropic API key').fill(FAKE_KEY);
  await page.getByRole('button', { name: 'Use this key' }).click();
  return turns;
}

const conversation = (page: Page) => page.getByRole('log');
const QUESTION = 'Bake a rye bread for me, please.';

test('bakes with the recipe it found by itself, and shows the bread', async ({ page }) => {
  const turns = await chatOnOwnKey(page);
  await conversation(page).getByRole('button', { name: QUESTION }).click();
  await expect(conversation(page)).toContainText('Cut it tomorrow.');
  await expect(bread(workbench(page)).getByRole('img')).toHaveAttribute('aria-label', 'A golden loaf, light and high');

  const first = turns[0]!.turn;
  expect(JSON.stringify(first.system)).toContain('This server has 2 skills');
  expect(first.tools!.map(({ name }) => name).sort()).toEqual(['bake', 'fold_dough', 'mix_dough', 'open_recipe', 'rest_dough']);
  // The bread is a page for the person, and the model never pays for it
  expect(JSON.stringify(turns.map(({ turn }) => turn))).not.toContain('<svg');

  await workbench(page).getByRole('textbox').fill('Thank you! Another one.');
  await page.keyboard.press('Enter');
  await expect(conversation(page).getByText('Cut it tomorrow.')).toHaveCount(2);
  const second = turns.find(({ turn }) => JSON.stringify(turn.messages.at(-1)).includes('Another one'))!.turn;
  expect(JSON.stringify(second.messages)).toContain('Cut it tomorrow.');
  expect(JSON.stringify(second.messages)).not.toContain('# Rye bread');
});

test('says so when the model fails, and tries again', async ({ page }) => {
  let isDown = true;
  await chatOnOwnKey(page, (turn) => (isDown ? undefined : answerTo(turn)));
  await conversation(page).getByRole('button', { name: QUESTION }).click();
  await expect(conversation(page).getByRole('alert')).toBeVisible({ timeout: 25_000 });
  isDown = false;
  await workbench(page).getByRole('button', { name: 'Try again' }).click();
  await expect(conversation(page)).toContainText('Cut it tomorrow.');
});

test("never sends or keeps the visitor's own AI key on this site", async ({ page, baseURL }) => {
  const sent: string[] = [];
  page.on('request', (request) => request.url().startsWith(baseURL!) && sent.push([request.url(), JSON.stringify(request.headers()), request.postData()].join('\n')));
  const turns = await chatOnOwnKey(page);
  await conversation(page).getByRole('button', { name: QUESTION }).click();
  await expect(conversation(page)).toContainText('Cut it tomorrow.');
  expect(new Set(turns.map(({ key }) => key))).toEqual(new Set([FAKE_KEY]));
  expect(sent.length).toBeGreaterThan(3);
  expect(sent.some((request) => request.includes(FAKE_KEY))).toBe(false);
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]))).not.toContain(FAKE_KEY);
});

test('keeps the shared chat closed until its owner opens it', async ({ request }) => {
  const response = await request.post('/api/chat', { data: { messages: [{ id: '1', role: 'user', parts: [{ type: 'text', text: 'Hello' }] }] } });
  expect(response.status()).toBe(403);
});
