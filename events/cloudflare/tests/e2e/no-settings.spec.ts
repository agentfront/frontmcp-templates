import { expect } from '@playwright/test';

import { letters, test } from '../helpers/harbor-page';

test('a Worker without its address says what to do, and promises nothing', async ({ page, request }) => {
  await page.goto('/');
  await expect(letters(page).getByRole('alert')).toContainText('as SITE_URL in vars');
  await expect(page.locator('.story').getByRole('alert')).toContainText('nobody can ask it anything yet');
  await expect(page.locator('.story').getByRole('link', { name: 'See what to do' })).toBeInViewport({ ratio: 1 });
  await expect(letters(page).getByRole('checkbox')).toHaveCount(0);
  expect((await request.post('/mcp', { data: {} })).status()).toBe(503);
  expect((await request.get('/oauth/authorize')).status()).toBe(503);
});
