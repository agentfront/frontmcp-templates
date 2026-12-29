import { expect } from '@playwright/test';

import { answers, story, test } from '../helpers/house-page';

test('a deployment without a store says what to do, and lets nobody in', async ({ page, request }) => {
  await page.goto('/');
  await expect(story(page).getByRole('alert')).toContainText('This deployment has no store yet. Nobody can sign in until then.');
  await expect(answers(page).getByRole('alert')).toContainText('add Upstash Redis');
  await expect(story(page).getByRole('listitem').getByRole('button').first()).toBeDisabled();
  expect((await request.post('/mcp', { data: {} })).status()).toBe(503);
  expect((await request.get('/oauth/authorize')).status()).toBe(503);
});
