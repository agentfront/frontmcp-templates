import { expect } from '@playwright/test';

import { letters, test } from '../helpers/harbour-page';

test('a deployment without a store says what to do, and promises nothing', async ({ page, request }) => {
  await page.goto('/');
  await expect(letters(page).getByRole('alert')).toContainText('add Upstash Redis');
  await expect(page.locator('.story').getByRole('alert')).toContainText('nobody can ask it anything yet');
  await expect(page.locator('.story').getByRole('link', { name: 'See what to do' })).toBeInViewport({ ratio: 1 });
  await expect(letters(page).getByRole('checkbox')).toHaveCount(0);
  expect((await request.post('/mcp', { data: {} })).status()).toBe(503);
});
