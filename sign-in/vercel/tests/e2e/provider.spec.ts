import { expect } from '@playwright/test';

import { answers, asker, breakIn, litRooms, story, talk, test, workbench } from '../helpers/house-page';

test('knows nobody before the sign-in, and only this person after it', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(story(page).getByRole('button', { name: 'Sign in' })).toBeVisible();
  for (const name of ['Mia', 'Theo', 'Olive']) await expect(page.locator('main')).not.toContainText(name);
  expect(await litRooms(page)).toEqual([]);
  await expect(page.locator('#build')).toContainText('/oauth/provider/sign-in/callback');

  await story(page).getByRole('button', { name: 'Sign in' }).click();
  await expect(asker(page, 'Kim')).toContainText('2 letters');
  await expect(story(page)).toBeInViewport();
  await expect(page.locator('main')).not.toContainText(/Three people|one of them\./);
  await expect(talk(page)).toContainText('Mailboxes 3 and 5 are full.');
  expect(await litRooms(page)).toEqual(['1', 'hall']);
  await expect(answers(page)).toContainText('find_full_mailboxes');
  await workbench(page).scrollIntoViewIfNeeded();
  await expect(workbench(page).getByRole('button', { name: /^find_full_mailboxes/ })).toBeVisible();
  for (const name of ['Mia', 'Theo', 'Olive']) await expect(page.locator('main')).not.toContainText(name);
  expect((await context.cookies()).filter(({ name }) => name.startsWith('house-')).map(({ name }) => name)).toEqual(['house-key-me']);

  await breakIn(page).getByRole('button', { name: 'Try all of them' }).click();
  await expect(breakIn(page).getByRole('status').filter({ hasText: 'stopped' })).toHaveText('5 of 5 stopped');

  await story(page).getByRole('button', { name: 'Sign out' }).click();
  await expect(story(page).getByRole('button', { name: 'Sign in' })).toBeVisible();
  await expect(page.locator('main')).not.toContainText('Kim');
});
