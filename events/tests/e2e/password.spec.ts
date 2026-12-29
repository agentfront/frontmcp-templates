import { expect } from '@playwright/test';

import { letters, requests, shipRow, test } from '../helpers/harbour-page';

const PASSWORD = 'made-up-for-tests-only';

test('one harbour, which only the password opens', async ({ page, browser, baseURL }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Every letter has a seal.');
  await expect(requests(page)).toContainText('Sign in to the harbour above first.');

  await letters(page).getByLabel('Password').fill('a wrong password');
  await letters(page).getByRole('button', { name: 'Sign in' }).click();
  await expect(letters(page).getByRole('alert')).toHaveText('This is not the password.');
  await letters(page).getByLabel('Password').fill(PASSWORD);
  await letters(page).getByRole('button', { name: 'Sign in' }).click();

  await shipRow(page, 'Aurora').getByRole('checkbox').check();
  await shipRow(page, 'Aurora').getByRole('button').click();
  await expect(letters(page)).toContainText('The Aurora is at pier 1');

  const stranger = await (await browser.newContext({ baseURL })).newPage();
  await stranger.goto('/');
  await expect(letters(stranger).getByLabel('Password')).toBeVisible();
  await expect(letters(stranger)).not.toContainText('Letters to this page');
  await stranger.context().close();

  await letters(page).getByRole('button', { name: 'Sign out' }).click();
  await expect(letters(page).getByLabel('Password')).toBeVisible();
});

test('stops guessing after five tries, also with the right password', async ({ request, baseURL }) => {
  const statuses: number[] = [];
  for (let attempt = 0; attempt < 6; attempt++) {
    const response = await request.post('/api/harbour', { headers: { origin: baseURL! }, data: { password: `guess ${attempt}` } });
    statuses.push(response.status());
  }
  expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
  const right = await request.post('/api/harbour', { headers: { origin: baseURL! }, data: { password: PASSWORD } });
  expect(right.status()).toBe(429);
});
