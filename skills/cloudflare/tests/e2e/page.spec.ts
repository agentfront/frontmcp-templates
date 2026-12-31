import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { describe } from '../../art/baked';
import { bake, type Baking, type Step } from '../../bakery/kitchen';
import { choose, collectErrors, kitchen, open, RECIPE_CHOICES, story, tricks, workbench } from '../helpers/bakery-page';

interface Chat extends Baking {
  question: string;
  model: string;
  withRecipe: boolean;
  opened: string[];
  steps: Step[];
}

const measured = JSON.parse(readFileSync('bakery/measured.json', 'utf8')) as { isSample: boolean; chats: Chat[] };
const first = measured.chats.find(({ withRecipe }) => !withRecipe)!;
const second = measured.chats.find(({ withRecipe, question, model }) => withRecipe && question === first.question && model === first.model)!;
const answerTo = (chat: Chat) => `Out of the oven: ${describe(bake(chat.steps, chat))}.`;

test('sends the steps of two real chats, and draws what the server answers', async ({ page }) => {
  await open(page);
  const sent: string[] = [];
  page.on('request', (request) => request.url().endsWith('/mcp') && sent.push(JSON.parse(request.postData() ?? '{}').params?.name));
  await story(page).getByRole('button', { name: 'Bake without the recipe' }).click();
  await expect(story(page).getByRole('status')).toHaveText(answerTo(first));
  expect(sent).not.toContain('open_recipe');
  await expect(story(page).locator('.now')).toContainText('You write your way down');

  await story(page).getByRole('button', { name: 'Bake with the recipe' }).click();
  await expect(story(page).getByRole('status')).toHaveText(answerTo(second));
  expect(sent.filter((name) => name === 'open_recipe')).toHaveLength(second.opened.length);
  expect(sent.filter((name) => name === 'bake')).toHaveLength(2);
  await expect(story(page).locator('.scene')).toHaveAttribute('data-recipe', 'open');
  await expect(story(page).getByRole('list', { name: 'What the model did' }).getByRole('listitem')).toHaveCount(second.opened.length + second.steps.length + 1);
});

test('moves the dough while it bakes, and never starts twice', async ({ page }) => {
  await page.goto('/');
  await story(page).getByRole('button', { name: 'Bake without the recipe' }).click();
  await expect(story(page).getByRole('button', { name: 'Bake with the recipe' })).toBeDisabled();
  await expect(story(page).locator('.scene')).toHaveAttribute('data-oven', 'on', { timeout: 8_000 });
  await expect(story(page).getByRole('status')).toContainText('Out of the oven', { timeout: 8_000 });
  await expect(story(page).locator('.scene .out path').first()).toBeAttached();
});

test('lets the visitor bake, first without the recipe and then with it', async ({ page }) => {
  await open(page);
  const recipe = kitchen(page).getByLabel('The recipe', { exact: true });
  await expect(recipe).toHaveCount(0);
  await choose(page, ['600 g', 'Fold 3 times', '1.5 h', '200']);
  const [without, withRecipe] = [kitchen(page).getByRole('figure').first(), kitchen(page).getByRole('figure').last()];
  await expect(without).toContainText('dark croissants, flat and heavy, 8 layers, butter ran out');

  await kitchen(page).getByRole('button', { name: 'Open the recipe' }).click();
  await expect(recipe).toContainText('540 g of water');
  await expect(kitchen(page).getByRole('button', { name: '170' })).toHaveAttribute('aria-disabled', 'true');
  await choose(page, RECIPE_CHOICES);
  await expect(withRecipe).toContainText('golden croissants, light and high, 27 layers');
  await expect(withRecipe).toContainText('Golden');
  await expect(without).toContainText('8 layers');

  await choose(page, ['4.5 h', '230']);
  await expect(withRecipe).toContainText('burned croissants');
});

test('can be baked with the keyboard alone', async ({ page }) => {
  await open(page);
  for (const name of RECIPE_CHOICES) {
    const button = kitchen(page).getByRole('button', { name, exact: true });
    await expect(button).toHaveAttribute('aria-disabled', 'false');
    // Nothing on the page tells when it runs, and before that no key does anything
    await expect(async () => {
      await button.focus();
      if ((await button.getAttribute('aria-pressed')) === 'false') await page.keyboard.press('Enter');
      await expect(button).toHaveAttribute('aria-pressed', 'true', { timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
    await expect(button).toBeFocused();
  }
  await expect(kitchen(page).getByRole('figure').first()).toContainText('golden croissants');
});

test('says so when the server does not answer, and goes on when it is back', async ({ page }) => {
  await open(page);
  await page.route('**/mcp', (route) => route.abort());
  await kitchen(page).getByRole('button', { name: '540 g' }).click();
  await expect(kitchen(page).getByRole('alert')).toContainText('did not answer');
  await story(page).getByRole('button', { name: 'Bake without the recipe' }).click();
  await expect(story(page).getByRole('alert')).toContainText('did not answer');
  await tricks(page).getByRole('button', { name: 'Hand in a made-up dough' }).click();
  await expect(tricks(page).getByRole('alert')).toContainText('did not answer');
  await page.unroute('**/mcp');
  await choose(page, RECIPE_CHOICES);
  await expect(kitchen(page).getByRole('figure').first()).toContainText('golden croissants');
  await story(page).getByRole('button', { name: 'Bake without the recipe' }).click();
  await expect(story(page).getByRole('status')).toContainText('Out of the oven');
});

test('stops every trick, and shows what the server said', async ({ page }) => {
  await open(page);
  await tricks(page).getByRole('button', { name: 'Try all of them' }).click();
  await expect(tricks(page)).toContainText('5 of 5 stopped');
  await expect(tricks(page)).toContainText('is not the digest of the list');
  await tricks(page).getByRole('button', { name: /Read a file outside/ }).click();
  await expect(tricks(page)).toContainText('Invalid file path "../../package.json"');
  await expect(tricks(page)).toContainText('This recipe has no such page. It has: SKILL.md, references/oven.md');
  await tricks(page).getByRole('button', { name: /Slip in a recipe/ }).click();
  await expect(tricks(page)).toContainText("Unknown arguments: 'text'");
});

test('shows one bread for each measured chat, and says that it is a sample', async ({ page }) => {
  await open(page);
  const trays = page.locator('#trays');
  await expect(trays.getByRole('img')).toHaveCount(measured.chats.length);
  await expect(trays.getByText('Small sample')).toHaveCount(measured.isSample ? 1 : 0);
  await expect(trays).toContainText('The kitchen is made up');
});

test('counts what an app reads from the files', async ({ page }) => {
  await open(page);
  await expect(page.locator('#reads').getByRole('listitem').filter({ hasText: 'When it bakes' })).toContainText(`${readFileSync('skills/bake-croissants/SKILL.md', 'utf8').length} characters`);
  await expect(page.locator('#reads').getByRole('listitem').filter({ hasText: 'ChatGPT' }).last()).toContainText('Not tried yet');
});

test('calls the tools by hand, and shows the bread and what the model reads', async ({ page }) => {
  await open(page);
  const tools = workbench(page);
  await tools.getByRole('button', { name: 'Call open_recipe' }).click();
  await expect(tools.getByRole('tabpanel', { name: 'You see' })).toContainText('# Croissants');
  await tools.getByRole('button', { name: /^mix_dough/ }).click();
  await tools.getByRole('button', { name: 'Call mix_dough' }).click();
  await expect(tools.getByRole('tabpanel', { name: 'You see' })).toContainText('no layers yet');
  await tools.getByRole('button', { name: /^bake/ }).click();
  await expect(tools.getByLabel(/^dough/)).toHaveValue(/^[\w-]+$/);
  await tools.getByRole('button', { name: 'Call bake' }).click();
  await expect(tools.frameLocator('iframe').getByRole('img')).toHaveAttribute('aria-label', 'A pale loaf, flat and heavy');
  await tools.getByRole('tab', { name: 'The model reads' }).click();
  await expect(tools.getByRole('tabpanel', { name: 'The model reads' })).toContainText('Out of the oven');
  await tools.getByRole('tab', { name: 'Code' }).click();
  await expect(tools.getByRole('tabpanel', { name: 'Code' })).toContainText("name: 'bake'");
});

test('teaches the next steps with the files that run', async ({ page, context, isMobile }) => {
  await open(page);
  const build = page.locator('#build');
  const name = /Add a recipe of your own/;
  await build.getByRole('tab', { name }).click();
  const step = build.getByRole('tabpanel', { name });
  await expect(step).toContainText('name: bake-white-bread');
  if (!isMobile) {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await step.getByRole('button', { name: 'Copy skills/bake-white-bread/SKILL.md' }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('195, for 48 minutes');
  }
  await build.getByRole('tab', { name }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(build.getByRole('tabpanel', { name: /Hand out the recipes/ })).toContainText('skillDir');
});

test('fits the screen from 320 to 1920 pixels, and logs no errors', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  await choose(page, RECIPE_CHOICES);
  await kitchen(page).getByRole('button', { name: 'Open the recipe' }).click();
  for (const width of [320, 390, 768, 1024, 1240, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), { message: `at ${width}` }).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});

test('is a page without JavaScript too', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('It doesn’t know');
  await expect(story(page).locator('.with-recipe').getByRole('img')).toHaveAttribute('aria-label', describe(bake(second.steps, second)));
  await expect(page.locator('#trays').getByRole('img').first()).toBeVisible();
  await context.close();
});

test('answers AI apps on an older MCP version, and lists the skills', async ({ request }) => {
  const send = (method: string, params: object) => request.post('/mcp', { headers: { accept: 'application/json, text/event-stream' }, data: { jsonrpc: '2.0', id: 1, method, params } });
  const started = await send('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'older-app', version: '1.0.0' } });
  expect(await started.text()).toContain('This server has 2 skills');
  expect(await (await send('skills/list', {})).text()).toContain('skill://bake-croissants/references/oven.md');
  const refused = await (await send('resources/read', { uri: 'skill://bake-croissants/../../package.json' })).text();
  expect(refused).toContain('Invalid file path');
  expect(refused).not.toContain('node_modules');
});
