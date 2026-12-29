import { expect, type Page } from '@playwright/test';

import { letters, openStill, requests, test } from '../helpers/harbour-page';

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
  messages: { role: string; content: unknown }[];
}

/** A made-up model that follows the Juniper, and tells the news when an event comes. */
function answerTo({ messages }: Turn) {
  const latest = JSON.stringify(messages.at(-1));
  if (latest.includes('[event]')) return say('Good news: the Juniper just came in with 600 rolls of wool, at pier 3.');
  return latest.includes('tool_result') ? say('I will tell you when the Juniper is in.') : call('follow_ship', { ship: 'Juniper' });
}

async function chatOnOwnKey(page: Page, answer: (turn: Turn) => object[] | undefined = answerTo) {
  const keys: (string | undefined)[] = [];
  await page.route('https://api.anthropic.com/**', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    keys.push(route.request().headers()['x-api-key']);
    const events = answer(route.request().postDataJSON() as Turn) as { type: string }[] | undefined;
    if (!events) return route.fulfill({ status: 500, headers: CORS, json: { type: 'error', error: { type: 'api_error', message: 'made-up failure' } } });
    return route.fulfill({ headers: { ...CORS, 'content-type': 'text/event-stream' }, body: toEvents(events) });
  });
  await openStill(page);
  await requests(page).getByRole('tab', { name: 'Chat' }).click();
  await page.getByLabel('Provider').selectOption('anthropic');
  await page.getByLabel('Anthropic API key').fill(FAKE_KEY);
  await page.getByRole('button', { name: 'Use this key' }).click();
  return keys;
}

const conversation = (page: Page) => page.getByRole('log');

test('the chat speaks by itself when the ship comes in', async ({ page }) => {
  await chatOnOwnKey(page);
  await conversation(page).getByRole('button', { name: 'Tell me when the Juniper comes in.' }).click();
  await expect(conversation(page)).toContainText('I will tell you when the Juniper is in.');
  await expect(requests(page)).toContainText('The Juniper waits outside.');
  await expect(page.getByRole('region', { name: 'Answer', exact: true })).toContainText('follow_ship(ship: "Juniper")');
  await expect(letters(page).getByRole('checkbox', { name: /Juniper/ })).toBeChecked();

  await requests(page).getByRole('button', { name: 'Let the Juniper in' }).click();
  await expect(conversation(page)).toContainText('A letter from the server');
  await expect(conversation(page)).toContainText('Good news: the Juniper just came in');
  await expect(conversation(page).getByText('Good news')).toHaveCount(1);
  await expect(requests(page)).not.toContainText('The Juniper waits outside.');
  await page.waitForTimeout(5_000);
  await expect(conversation(page).getByText('Good news')).toHaveCount(1);
});

test('shows the letter also when the model fails, and tries again', async ({ page }) => {
  let isDown = true;
  await chatOnOwnKey(page, (turn) => (JSON.stringify(turn.messages.at(-1)).includes('[event]') && isDown ? undefined : answerTo(turn)));
  await conversation(page).getByRole('button', { name: 'Tell me when the Juniper comes in.' }).click();
  await requests(page).getByRole('button', { name: 'Let the Juniper in' }).click();
  await expect(conversation(page)).toContainText('The Juniper is at pier 3, with 600 rolls of wool.');
  await expect(conversation(page).getByRole('alert')).toBeVisible({ timeout: 25_000 });
  isDown = false;
  await requests(page).getByRole('button', { name: 'Try again' }).click();
  await expect(conversation(page)).toContainText('Good news: the Juniper just came in');
});

test("never sends the visitor's key to this site", async ({ page, baseURL }) => {
  const sent: string[] = [];
  page.on('request', (request) => request.url().startsWith(baseURL!) && sent.push([request.url(), JSON.stringify(request.headers()), request.postData()].join('\n')));
  const keys = await chatOnOwnKey(page);
  await conversation(page).getByRole('button', { name: 'Tell me when the Juniper comes in.' }).click();
  await expect(conversation(page)).toContainText('I will tell you when the Juniper is in.');
  expect(new Set(keys)).toEqual(new Set([FAKE_KEY]));
  expect(sent.some((request) => request.includes(FAKE_KEY))).toBe(false);
});
