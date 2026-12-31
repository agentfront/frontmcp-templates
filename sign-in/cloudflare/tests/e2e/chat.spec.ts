import { expect, type Page } from '@playwright/test';

import { openStill, test, workbench } from '../helpers/house-page';

const FAKE_KEY = 'fake-key-for-tests-0123456789';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };

const START = { type: 'message_start', message: { id: 'message', type: 'message', role: 'assistant', model: 'test', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } };
const finish = (reason: string) => [
  { type: 'content_block_stop', index: 0 },
  { type: 'message_delta', delta: { stop_reason: reason, stop_sequence: null }, usage: { output_tokens: 1 } },
  { type: 'message_stop' },
];

const say = (text: string) => [START, { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }, { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } }, ...finish('end_turn')];

const call = (name: string, input: object) => [
  START,
  { type: 'content_block_start', index: 0, content_block: { type: 'tool_use', id: `call_${name}`, name, input: {} } },
  { type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: JSON.stringify(input) } },
  ...finish('tool_use'),
];

const toEvents = (events: { type: string }[]) => events.map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join('');

interface Turn {
  tools?: unknown[];
  messages: { role: string; content: unknown }[];
}

/** A made-up model that looks into the mailbox, and says what the server said. */
function answerTo({ messages, tools }: Turn) {
  const latest = JSON.stringify(messages.at(-1));
  if (!latest.includes('tool_result')) return call('get_my_mail', {});
  const from = /from\W+([A-Z][\w ]+)/.exec(latest)?.[1];
  return say(`The first letter is from ${from}. I have ${tools?.length} tools.`);
}

async function chatOnOwnKey(page: Page, person: string, answer: (turn: Turn) => object[] | undefined = answerTo) {
  const keys: (string | undefined)[] = [];
  await page.route('https://api.anthropic.com/**', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    keys.push(route.request().headers()['x-api-key']);
    const events = answer(route.request().postDataJSON() as Turn) as { type: string }[] | undefined;
    if (!events) return route.fulfill({ status: 500, headers: CORS, json: { type: 'error', error: { type: 'api_error', message: 'made-up failure' } } });
    return route.fulfill({ headers: { ...CORS, 'content-type': 'text/event-stream' }, body: toEvents(events) });
  });
  await openStill(page);
  await workbench(page).getByRole('button', { name: person, exact: true }).click();
  await workbench(page).getByRole('tab', { name: 'Chat' }).click();
  await page.getByLabel('Provider', { exact: true }).selectOption('anthropic');
  await page.getByLabel('Anthropic API key').fill(FAKE_KEY);
  await page.getByRole('button', { name: 'Use this key' }).click();
  return keys;
}

const conversation = (page: Page) => page.getByRole('log');

const QUESTION = 'What’s in my mailbox?';
const askInChat = (page: Page) => conversation(page).getByRole('button', { name: QUESTION }).click();

test('the chat speaks as the chosen person, with their tools only', async ({ page }) => {
  await chatOnOwnKey(page, 'Mia');
  await askInChat(page);
  await expect(conversation(page)).toContainText('The first letter is from Aunt Rosa. I have 2 tools.');
  await expect(workbench(page).getByRole('region', { name: 'Answer', exact: true })).toContainText('3 letters for apartment 2');

  await workbench(page).getByRole('button', { name: 'Olive', exact: true }).click();
  await expect(conversation(page)).not.toContainText('Aunt Rosa');
  await askInChat(page);
  await expect(conversation(page)).toContainText('The first letter is from Lift Service. I have 3 tools.');

  await workbench(page).getByRole('button', { name: 'Mia', exact: true }).click();
  await expect(conversation(page)).toContainText('Aunt Rosa');
});

test('says so when the model fails, and tries again', async ({ page }) => {
  let isDown = true;
  await chatOnOwnKey(page, 'Theo', (turn) => (isDown ? undefined : answerTo(turn)));
  await askInChat(page);
  await expect(conversation(page).getByRole('alert')).toBeVisible({ timeout: 25_000 });
  isDown = false;
  await workbench(page).getByRole('button', { name: 'Try again' }).click();
  await expect(conversation(page)).toContainText('The first letter is from Blue Note Records.');
});

test("never sends the visitor's own AI key to this site", async ({ page, baseURL }) => {
  const sent: string[] = [];
  page.on('request', (request) => request.url().startsWith(baseURL!) && sent.push([request.url(), JSON.stringify(request.headers()), request.postData()].join('\n')));
  const keys = await chatOnOwnKey(page, 'Mia');
  await askInChat(page);
  await expect(conversation(page)).toContainText('Aunt Rosa');
  expect(new Set(keys)).toEqual(new Set([FAKE_KEY]));
  expect(sent.some((request) => request.includes(FAKE_KEY))).toBe(false);
});
