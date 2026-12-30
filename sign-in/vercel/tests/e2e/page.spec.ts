import { expect } from '@playwright/test';

import { answers, asker, breakIn, litRooms, openKey, openStill, story, talk, test, workbench } from '../helpers/house-page';

test('gives three people three answers to the same question', async ({ page }) => {
  await openStill(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Same question. Your answer.');
  await expect(asker(page, 'Mia')).toContainText('3 letters');
  await expect(asker(page, 'Theo')).toContainText('1 letter');
  await expect(asker(page, 'Olive')).toContainText('2 letters');
  expect(await litRooms(page)).toEqual(['1', 'hall']);
  await expect(page.locator('.scene')).toHaveAttribute('data-extra-door', 'shown');

  const [mia, theo, olive] = [0, 1, 2].map((index) => answers(page).getByRole('list').first().locator('> li').nth(index));
  await expect(mia!).toContainText('A postcard from Lisbon');
  await expect(theo!).toContainText('Your record is on its way');
  await expect(theo!).not.toContainText('find_full_mailboxes');
  await expect(mia!).not.toContainText('find_full_mailboxes');
  await expect(olive!).toContainText('find_full_mailboxes');
});

test('lights only the room of the person who asks, and draws the extra door for nobody else', async ({ page }) => {
  await openStill(page);
  await asker(page, 'Mia').getByRole('button').click();
  await expect(talk(page)).toContainText('Aunt Rosa: a postcard from Lisbon');
  expect(await litRooms(page)).toEqual(['2', 'hall']);
  await expect(page.locator('.scene')).not.toHaveAttribute('data-extra-door');
  await expect(page.locator('.full-sign.is-shown')).toHaveCount(0);
});

test('keeps the door shut without a key, by a real answer of the real server', async ({ page }) => {
  await openStill(page);
  const answer = page.waitForResponse((response) => new URL(response.url()).pathname === '/mcp');
  await asker(page, 'Somebody').getByRole('button').click();
  expect((await answer).status()).toBe(401);
  await expect(asker(page, 'Somebody')).toContainText('Refused, 401');
  await expect(page.locator('.scene')).toHaveAttribute('data-door', 'refused');
  expect(await litRooms(page)).toEqual([]);
});

test('plays its film by itself, and stops at a good picture', async ({ page }) => {
  test.setTimeout(70_000);
  await page.goto('/');
  await expect(asker(page, 'Mia')).toContainText('At the door');
  await expect(page.locator('.sky .letter').first()).toBeVisible({ timeout: 20_000 });
  await expect(asker(page, 'Mia')).toContainText('3 letters', { timeout: 20_000 });
  await expect(talk(page)).toContainText('Mailboxes 3 and 5 are full.', { timeout: 40_000 });
  await expect(story(page).getByRole('button', { name: 'Play again' })).toBeVisible();
  await page.waitForTimeout(1_500);
  await expect(page.locator('.scene')).toHaveAttribute('data-extra-door', 'shown');
  await expect(page.locator('.walker')).toHaveCount(3);
});

test('stops when somebody chooses in the middle of the film', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await expect(asker(page, 'Mia')).toContainText('At the door');
  await asker(page, 'Theo').getByRole('button').click();
  await expect(talk(page)).toContainText('Blue Note Records', { timeout: 20_000 });
  await page.waitForTimeout(4_000);
  await expect(talk(page)).toContainText('Blue Note Records');
  expect(await litRooms(page)).toEqual(['4', 'hall']);
});

test('stops every try to get in', async ({ page }) => {
  await openStill(page);
  await breakIn(page).getByRole('button', { name: 'Write another name on your key' }).click();
  await expect(breakIn(page)).toContainText('signature verification failed');
  await expect(breakIn(page)).toContainText('demo:olive');
  await breakIn(page).getByRole('button', { name: 'Try all of them' }).click();
  await expect(breakIn(page).getByRole('status').filter({ hasText: 'stopped' })).toHaveText('6 of 6 stopped');
  await expect(breakIn(page)).toContainText('not found');
  await breakIn(page).getByRole('button', { name: 'Ask for Theo’s mail' }).click();
  await expect(breakIn(page)).toContainText("Unknown arguments: 'apartment'");
  await expect(breakIn(page)).not.toContainText('Blue Note');
  await breakIn(page).getByRole('tab', { name: 'Request' }).click();
  await expect(breakIn(page)).toContainText('"apartment": 4');
  await expect(breakIn(page)).not.toContainText(/eyJ[\w-]{20}/);
});

test('shows what a key says, and not the key', async ({ page }) => {
  await openStill(page);
  await openKey(page).getByRole('button', { name: 'Mia' }).click();
  await expect(openKey(page)).toContainText('demo:mia');
  await expect(openKey(page)).toContainText('/mcp');
  await expect(openKey(page)).toContainText('the seal, not shown');
  expect(await page.content()).not.toMatch(/eyJ[\w-]{20}/);
});

test('calls the tools as one person', async ({ page }) => {
  await openStill(page);
  await workbench(page).getByRole('button', { name: 'Theo', exact: true }).click();
  const answer = workbench(page).getByRole('region', { name: 'Answer', exact: true });
  await expect(answer).toContainText('1 letter for apartment 4');
  await expect(workbench(page)).not.toContainText('find_full_mailboxes');
  await workbench(page).getByRole('button', { name: /^get_laundry_day/ }).click();
  await workbench(page).getByRole('button', { name: 'Call get_laundry_day' }).click();
  await expect(answer.getByRole('listitem').filter({ hasText: '14:00' })).toContainText('Yours');
  await answer.getByRole('tab', { name: 'Code' }).click();
  await expect(answer).toContainText('class GetLaundryDayTool');
});

test('an AI app opens the sign-in page, and gets the key of the person who is chosen', async ({ page, request, baseURL }) => {
  const redirect = 'http://localhost:33418/callback';
  const registered = await request.post('/oauth/register', { data: { client_name: 'Made-up app', redirect_uris: [redirect], token_endpoint_auth_method: 'none' } });
  const { client_id } = (await registered.json()) as { client_id: string };
  const query = new URLSearchParams({ client_id, redirect_uri: redirect, response_type: 'code', code_challenge: 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM', code_challenge_method: 'S256', state: 'made-up' });
  await page.route('http://localhost:33418/**', (route) => route.fulfill({ body: 'the app is connected' }));
  await page.goto(`${baseURL}/oauth/authorize?${query}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Who are you?');
  await expect(page.locator('main')).toContainText('The key goes to an app on this computer');
  await expect(page.locator('main')).toContainText('This is a demo.');
  await page.getByRole('button', { name: /Theo/ }).click();
  await expect(page.getByText('the app is connected')).toBeVisible();
  const code = new URL(page.url()).searchParams.get('code')!;
  const form = { client_id, redirect_uri: redirect, grant_type: 'authorization_code', code, code_verifier: 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk' };
  const { access_token } = (await (await request.post('/oauth/token', { form })).json()) as { access_token: string };
  const headers = { accept: 'application/json, text/event-stream', authorization: `Bearer ${access_token}` };
  const answer = await request.post('/mcp', { headers, data: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_my_mail', arguments: {} } } });
  expect(await answer.text()).toContain('Blue Note Records');
});

test('says so when the server does not answer, and recovers', async ({ page }) => {
  await openStill(page);
  await page.route(/\/(mcp|api)/, (route) => route.abort());
  await asker(page, 'Mia').getByRole('button').click();
  await expect(talk(page).getByRole('alert')).toContainText('The server did not answer.');
  await page.unroute(/\/(mcp|api)/);
  await asker(page, 'Mia').getByRole('button').click();
  await expect(talk(page)).toContainText('a postcard from Lisbon');
});

test('works with the keyboard alone', async ({ page }) => {
  await openStill(page);
  await asker(page, 'Theo').getByRole('button').focus();
  await page.keyboard.press('Enter');
  await expect(talk(page)).toContainText('Blue Note Records');
  await page.getByRole('tab', { name: /Run it/ }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('tabpanel', { name: /Know who asks/ })).toContainText('email_verified === false');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('tabpanel', { name: /Hide a tool/ })).toContainText("any: ['caretaker']");
});

test('fits the screen, keeps its keys from scripts, and logs no errors', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  await openStill(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => document.cookie)).toBe('');
  const cookies = await context.cookies();
  expect(cookies.map(({ name }) => name.replace('__Host-', '')).sort()).toEqual(['house-key-mia', 'house-key-olive', 'house-key-theo']);
  for (const cookie of cookies) expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Strict' });
  expect(errors).toEqual([]);
});

for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }, { width: 1024, height: 768 }, { width: 768, height: 1024 }]) {
  test(`shows the house without scrolling at ${viewport.width} pixels`, async ({ page }, { project }) => {
    test.skip(project.name === 'phone', 'the size is set here');
    await page.setViewportSize(viewport);
    await openStill(page);
    await expect(page.locator('.scene [data-room="1"]')).toBeInViewport({ ratio: 0.95 });
    await expect(page.locator('.scene .mailbox').last()).toBeInViewport({ ratio: 0.95 });
  });
}
