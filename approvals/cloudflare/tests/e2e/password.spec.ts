import { expect, test, type Page } from '@playwright/test';

const PASSWORD = 'made-up-for-tests-only';
const desk = (page: Page) => page.locator('#desk');

test.describe.configure({ mode: 'serial' });

test('one desk, which only the password opens', async ({ page, browser, baseURL }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Your desk.');
  await expect(page.locator('#connect pre').first()).toHaveText(`${baseURL}/mcp`);

  await page.getByLabel(/^ticketId/).fill('T-204');
  await page.getByLabel(/^amount/).fill('240');
  await page.getByRole('button', { name: 'Call refund_ticket' }).click();
  const answer = page.getByRole('region', { name: 'Answer', exact: true });
  await expect(answer).toContainText('€240 for T-204 waits for a person.');
  await expect(desk(page)).not.toContainText('Noor Becker');

  await desk(page).getByLabel('Password').fill('a wrong password');
  await desk(page).getByRole('button', { name: 'Sign in' }).click();
  await expect(desk(page).getByRole('alert')).toHaveText('This is not the password.');
  await desk(page).getByLabel('Password').fill(PASSWORD);
  await desk(page).getByRole('button', { name: 'Sign in' }).click();
  await desk(page).getByRole('button', { name: 'Yes, refund €240' }).click();
  await expect(desk(page)).toContainText('You said yes, not paid yet');

  await page.getByRole('button', { name: 'Call refund_ticket' }).click();
  await expect(answer).toContainText('€240 for T-204 is paid.');
  await expect(desk(page)).toContainText('After your yes');

  const stranger = await (await browser.newContext({ baseURL })).newPage();
  await stranger.goto('/');
  await expect(desk(stranger).getByLabel('Password')).toBeVisible();
  await expect(desk(stranger)).not.toContainText('Noor Becker');
  await stranger.context().close();

  await desk(page).getByRole('button', { name: 'Sign out' }).click();
  await expect(desk(page).getByLabel('Password')).toBeVisible();
});

test('stops guessing after five tries, also with the right password', async ({ request, baseURL }) => {
  const statuses: number[] = [];
  for (let attempt = 0; attempt < 6; attempt++) {
    const response = await request.post('/api/desk', { headers: { origin: baseURL! }, data: { password: `guess ${attempt}` } });
    statuses.push(response.status());
  }
  expect(statuses).toContain(429);
  const right = await request.post('/api/desk', { headers: { origin: baseURL! }, data: { password: PASSWORD } });
  expect(right.status()).toBe(429);
});
