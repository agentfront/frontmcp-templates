import { randomInt } from 'node:crypto';

import { expect, test as base, type APIRequestContext, type Locator, type Page } from '@playwright/test';

const ID = /"pictureId":"([0-9a-f]{32})"/;

/** Calls a tool as an AI app on an older MCP version does: one plain request. */
export async function callTool(request: APIRequestContext, name: string, input: object) {
  const response = await request.post('/mcp', { headers: { accept: 'application/json, text/event-stream' }, data: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: input } } });
  const text = await response.text();
  return JSON.parse(text.split('\n').find((line) => line.startsWith('data: '))?.slice(6) ?? text).result;
}

/** Every test comes from a network of its own, and cancels the pictures it started. */
export const test = base.extend({
  extraHTTPHeaders: async ({}, use) => {
    // Cloudflare refuses a request that brings this header itself
    await use(process.env.BASE_URL ? {} : { 'cf-connecting-ip': `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` });
  },
  page: async ({ page, request }, use) => {
    const started = new Set<string>();
    page.on('response', async (response) => {
      if (!response.url().endsWith('/mcp')) return;
      const id = ID.exec((await response.text().catch(() => '')).replaceAll('\\"', '"'))?.[1];
      if (id) started.add(id);
    });
    await use(page);
    for (const pictureId of started) await callTool(request, 'cancel_picture', { pictureId });
  },
});

export const story = (page: Page) => page.locator('.story');
export const print = (page: Page) => page.locator('.print');
export const now = (page: Page) => page.locator('.now');
export const log = (page: Page) => page.locator('#log');
export const workbench = (page: Page) => page.locator('#tools');
export const widget = (place: Locator) => place.frameLocator('iframe[title="Picture"]');

/** The page with every movement already at its end, and one picture at work. */
export async function openAndStart(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await story(page).getByRole('button', { name: 'Take a picture' }).click();
  await expect(story(page)).toContainText('The chat is closed', { timeout: 15_000 });
}

export async function openChat(page: Page) {
  await story(page).getByRole('button', { name: /^Ask (how it is going|for your picture)$/ }).click();
  await expect(widget(story(page)).getByRole('heading', { name: 'Whirlpool Galaxy' })).toBeVisible({ timeout: 15_000 });
}

export const waitForClouds = (page: Page) => expect(now(page)).toContainText('It asks you', { timeout: 45_000 });

/** Every error that the browser writes down while a test runs. */
export function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}
