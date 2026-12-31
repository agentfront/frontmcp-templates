import { expect } from '@playwright/test';

import { letters, openStill, requests, shipRow, talk, test, who, yourTurn } from '../helpers/harbor-page';

test('asks once, and the server speaks first when the ship comes in', async ({ page }) => {
  await openStill(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ask once. It tells you when.');
  await expect(talk(page)).toContainText('The chat is closed.');
  await expect(letters(page)).toContainText('No letters yet.');

  await yourTurn(page).getByRole('button', { name: 'Let the Aurora in' }).click();
  await expect(talk(page)).toContainText('The Aurora is at pier 1, with 40 crates of oranges.');
  await expect(who(page, 'The Aurora')).toContainText(/Letter in \d+\sms/);
  await expect(letters(page)).toContainText('Letters to this page (1)');
  await expect(letters(page)).toContainText('webhook-signature');

  await yourTurn(page).getByRole('button', { name: 'Let the Marigold in' }).click();
  await expect(talk(page)).toContainText('the server sent 0 letters');
  await expect(who(page, 'The Marigold')).toContainText('No letter');
  await expect(letters(page)).toContainText('Letters to this page (1)');
});

test('opens one harbor when somebody comes back to the page while it opens', async ({ page }) => {
  let opened = 0;
  await page.route('**/api/harbor', async (route) => {
    if (route.request().method() === 'POST') {
      opened += 1;
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await new Promise((resolve) => setTimeout(resolve, 1_000));
    }
    await route.continue();
  });
  await openStill(page);
  expect(opened).toBe(1);
});

test('refuses the letter of the pirates, by a real answer of the real inbox', async ({ page }) => {
  await openStill(page);
  await yourTurn(page).getByRole('button').click();
  await yourTurn(page).getByRole('button', { name: 'Let the Marigold in' }).click();
  const answer = page.waitForResponse((response) => response.url().includes('/api/app/letters/'));
  await yourTurn(page).getByRole('button', { name: 'Let the pirates try' }).click();
  expect((await answer).status()).toBe(401);
  await expect(who(page, 'The pirates')).toContainText('Refused, 401');
  await expect(letters(page)).toContainText('Letters to this page (1)');

  await yourTurn(page).getByRole('button', { name: 'Start again' }).click();
  await expect(yourTurn(page)).toContainText('The Aurora waits outside');
  await expect(letters(page)).toContainText('Letters to this page (0)');
});

test('moves, starts again in the middle of the flight, and still tells the truth', async ({ page }) => {
  // Ships and birds go slower when a machine draws few pictures a second
  test.setTimeout(250_000);
  await page.goto('/');
  await yourTurn(page).getByRole('button', { name: 'Let the Aurora in' }).click({ timeout: 60_000 });
  await expect(page.locator('.bird.has-letter')).toBeVisible({ timeout: 60_000 });
  await page.locator('.story-picker').getByRole('button', { name: 'Start again' }).click();
  await expect(who(page, 'The Aurora')).toContainText('Waits outside', { timeout: 60_000 });
  await expect(page.locator('.bird.has-letter')).toHaveCount(0);
  await yourTurn(page).getByRole('button', { name: 'Let the Aurora in' }).click();
  await expect(talk(page)).toContainText('The Aurora is at pier 1', { timeout: 60_000 });
});

test('the ships below and the harbor above are the same', async ({ page }) => {
  await openStill(page);
  await shipRow(page, 'Aurora').getByRole('button').click();
  await expect(talk(page)).toContainText('The Aurora is at pier 1');
  await shipRow(page, 'Marigold').getByRole('checkbox').check();
  await expect(who(page, 'The Marigold')).toContainText('You asked about her too');
  await shipRow(page, 'Marigold').getByRole('button').click();
  await expect(talk(page)).toContainText('The Marigold is at pier 2');
  await letters(page).getByRole('button', { name: 'Send all ships out again' }).click();
  await expect(yourTurn(page)).toContainText('The Aurora waits outside');
});

test('goes on where it was after a reload', async ({ page }) => {
  await openStill(page);
  await yourTurn(page).getByRole('button').click();
  await expect(yourTurn(page)).toContainText('The Marigold waits too');
  await page.reload();
  await expect(yourTurn(page)).toContainText('The Marigold waits too');
  await expect(talk(page)).toContainText('The Aurora is at pier 1');
});

test('shows every request of a subscription', async ({ page }) => {
  await openStill(page);
  const answer = page.getByRole('region', { name: 'Answer', exact: true });
  await expect(answer).toContainText('events/list');
  await answer.getByRole('tab', { name: 'Answer' }).click();
  await expect(answer).toContainText('"ship.arrived"');
  await answer.getByRole('tab', { name: 'Request' }).click();

  await requests(page).getByRole('button', { name: 'Subscribe', exact: true }).click();
  await expect(answer).toContainText('"mode": "webhook"');
  await expect(answer).not.toContainText(/whsec_[A-Za-z0-9+/]{20}/);
  await requests(page).getByRole('button', { name: 'Let her in' }).click();
  await expect(answer).toContainText('webhook-signature: v1,');
  await expect(answer).toContainText('"cargo": "a grand piano"');

  await requests(page).getByRole('button', { name: 'Unsubscribe' }).click();
  await expect(answer).toContainText('events/unsubscribe');
  await letters(page).getByRole('button', { name: 'Send all ships out again' }).click();
  await shipRow(page, 'Kestrel').getByRole('button').click();
  await expect(shipRow(page, 'Kestrel')).toContainText('No letter');
});

test('is not fooled by a wrong letter, and shows one that comes twice once', async ({ page }) => {
  await openStill(page);
  const answer = page.getByRole('region', { name: 'Answer', exact: true });
  for (const [trick, status] of [
    ['Change a word', '401'],
    ['Make up a seal', '401'],
    ['Send an old one', '401'],
    ['Send it twice', '200'],
  ] as const) {
    await requests(page).getByRole('button', { name: trick }).click();
    await expect(requests(page).getByRole('button', { name: trick })).toBeEnabled();
    await expect(answer.locator('div').first()).toBeVisible();
    await expect(answer).toContainText(status);
  }
  await expect(letters(page)).toContainText('Letters to this page (1)');
});

test('calls the tools', async ({ page }) => {
  await openStill(page);
  const answer = page.getByRole('region', { name: 'Answer', exact: true });
  await requests(page).getByRole('tab', { name: 'Tools' }).click();
  await requests(page).getByRole('button', { name: 'Call list_ships' }).click();
  await expect(answer).toContainText('From Whitby');
  await answer.getByRole('tab', { name: 'Code' }).click();
  await expect(answer).toContainText('class ListShipsTool');
});

test('nobody else sees this harbor', async ({ page, browser, baseURL }) => {
  await openStill(page);
  await yourTurn(page).getByRole('button').click();
  await expect(letters(page)).toContainText('Letters to this page (1)');
  const stranger = await (await browser.newContext({ baseURL, reducedMotion: 'reduce' })).newPage();
  await stranger.goto('/');
  await expect(yourTurn(stranger)).toContainText('The Aurora waits outside');
  await expect(letters(stranger)).toContainText('Letters to this page (0)');
  await stranger.context().close();
});

test('says so when the server does not answer, and recovers', async ({ page }) => {
  await openStill(page);
  await page.route(/\/(mcp|api)/, (route) => route.abort());
  await yourTurn(page).getByRole('button').click();
  await expect(yourTurn(page).getByRole('alert')).toContainText('The server did not answer.');
  await expect(letters(page)).toContainText('The server does not answer. Trying again.', { timeout: 10_000 });

  await page.unroute(/\/(mcp|api)/);
  await yourTurn(page).getByRole('button', { name: 'Let the Aurora in' }).click();
  await expect(talk(page)).toContainText('The Aurora is at pier 1');
  await expect(letters(page)).toContainText('Updates by itself');
});

test('an AI app signs in with one click, and gets the harbor of this browser', async ({ page, request, baseURL }) => {
  await openStill(page);
  const redirect = 'http://localhost:33418/callback';
  const registered = await request.post('/oauth/register', { data: { client_name: 'Made-up app', redirect_uris: [redirect], token_endpoint_auth_method: 'none' } });
  const { client_id } = (await registered.json()) as { client_id: string };
  const query = new URLSearchParams({ client_id, redirect_uri: redirect, response_type: 'code', code_challenge: 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM', code_challenge_method: 'S256', state: 'made-up' });
  await page.route('http://localhost:33418/**', (route) => route.fulfill({ body: 'the app is connected' }));
  await page.goto(`${baseURL}/oauth/authorize?${query}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Made-up app wants to hear when your ships come in');
  await expect(page.locator('dl')).toContainText('an app on this computer');
  await page.getByRole('button', { name: 'Connect' }).click();
  await expect(page.getByText('the app is connected')).toBeVisible();
  expect(new URL(page.url()).searchParams.get('code')).toBeTruthy();
});

test('works with the keyboard alone', async ({ page }) => {
  await openStill(page);
  await yourTurn(page).getByRole('button').focus();
  await page.keyboard.press('Enter');
  await expect(talk(page)).toContainText('The Aurora is at pier 1');

  await page.getByRole('tab', { name: /Run it/ }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('tabpanel', { name: /Declare an event/ })).toContainText("name: 'order.shipped'");
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('tabpanel', { name: /Say that it happened/ })).toContainText('audience: { sub: customerId }');
});

test('fits the screen, keeps its secret from scripts, and logs no errors', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  await openStill(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => document.cookie)).toBe('');
  const [cookie] = await context.cookies();
  expect(cookie).toMatchObject({ name: 'harbor', httpOnly: true, sameSite: 'Strict' });
  expect(await page.content()).not.toContain(cookie!.value);
  expect(errors).toEqual([]);
});

for (const viewport of [{ width: 1440, height: 800 }, { width: 1280, height: 720 }, { width: 1024, height: 700 }, { width: 900, height: 700 }, { width: 768, height: 1024 }]) {
  test(`shows the button without scrolling at ${viewport.width} pixels`, async ({ page }, { project }) => {
    test.skip(project.name === 'phone', 'the size is set here');
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(yourTurn(page).getByRole('button', { name: 'Let the Aurora in' })).toBeInViewport({ ratio: 1, timeout: 20_000 });
  });
}

test('shows the button without scrolling on a phone', async ({ page }, { project }) => {
  test.skip(project.name === 'desktop', 'the size is the one of the phone');
  await page.setViewportSize({ width: 390, height: 740 });
  await page.goto('/');
  await expect(yourTurn(page).getByRole('button', { name: 'Let the Aurora in' })).toBeInViewport({ ratio: 1, timeout: 20_000 });
});
