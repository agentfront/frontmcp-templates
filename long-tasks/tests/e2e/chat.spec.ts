import { expect, type Page } from '@playwright/test';

import { test, widget, workbench } from '../helpers/observatory-page';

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
  tools?: { name: string }[];
  messages: { role: string; content: unknown }[];
}

const ID = /[0-9a-f]{32}/;

/** A made-up model. It takes a picture, looks at it when it is asked, and says which tools it has. */
function answerTo({ messages, tools }: Turn) {
  const latest = JSON.stringify(messages.at(-1));
  if (latest.includes('tool_result')) return say(`Done. I have these tools: ${tools?.map(({ name }) => name).join(', ')}.`);
  if (latest.includes('Take a picture')) return call(messages.length, 'take_picture', { target: 'sombrero' });
  return call(messages.length, 'get_picture', { pictureId: ID.exec(JSON.stringify(messages))![0] });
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
  await page.goto('/');
  await workbench(page).getByRole('tab', { name: 'Ask an AI' }).click();
  await page.getByLabel('Provider', { exact: true }).selectOption('anthropic');
  await page.getByLabel('Anthropic API key').fill(FAKE_KEY);
  await page.getByRole('button', { name: 'Use this key' }).click();
  return turns;
}

const conversation = (page: Page) => page.getByRole('log');
const QUESTION = 'Take a picture of the Sombrero Galaxy.';

test('starts a picture, shows it later, and hears what the person did on the page', async ({ page }) => {
  const turns = await chatOnOwnKey(page);
  await conversation(page).getByRole('button', { name: QUESTION }).click();
  await expect(conversation(page)).toContainText('I have these tools: answer_question, cancel_picture, get_picture, take_picture.');
  await workbench(page).getByRole('textbox').fill('How is my picture?');
  await page.keyboard.press('Enter');
  const picture = widget(workbench(page));
  await expect(picture.getByRole('heading', { name: 'Sombrero Galaxy' })).toBeVisible();

  await picture.getByRole('button', { name: 'Cancel' }).click();
  await expect(workbench(page).getByRole('region', { name: 'What the model knows from the page' })).toContainText('cancelled');
  await workbench(page).getByRole('textbox').fill('What do you see on it?');
  await page.keyboard.press('Enter');
  await expect(conversation(page)).toContainText('With news from the picture');
  const asked = turns.find(({ turn }) => JSON.stringify(turn.messages.at(-1)).includes('What do you see'))!;
  expect(JSON.stringify(asked.turn.messages.at(-1))).toMatch(/Picture: .*cancelled/);
  expect(JSON.stringify(turns[0]!.turn.messages)).not.toContain('Picture: ');
});

test('says so when the model fails, and tries again', async ({ page }) => {
  let isDown = true;
  await chatOnOwnKey(page, (turn) => (isDown ? undefined : answerTo(turn)));
  await conversation(page).getByRole('button', { name: QUESTION }).click();
  await expect(conversation(page).getByRole('alert')).toBeVisible({ timeout: 25_000 });
  isDown = false;
  await workbench(page).getByRole('button', { name: 'Try again' }).click();
  await expect(conversation(page)).toContainText('Done.');
});

test("never sends or keeps the visitor's own AI key on this site", async ({ page, baseURL }) => {
  const sent: string[] = [];
  page.on('request', (request) => request.url().startsWith(baseURL!) && sent.push([request.url(), JSON.stringify(request.headers()), request.postData()].join('\n')));
  const turns = await chatOnOwnKey(page);
  await conversation(page).getByRole('button', { name: QUESTION }).click();
  await expect(conversation(page)).toContainText('Done.');
  expect(new Set(turns.map(({ key }) => key))).toEqual(new Set([FAKE_KEY]));
  expect(sent.length).toBeGreaterThan(3);
  expect(sent.some((request) => request.includes(FAKE_KEY))).toBe(false);
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]))).not.toContain(FAKE_KEY);
});
