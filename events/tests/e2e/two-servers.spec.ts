import { expect } from '@playwright/test';

import { letters, openStill, shipRow, test, yourTurn } from '../helpers/harbour-page';

test('asks on one server, and hears about it from the other', async ({ page, context }, { project }) => {
  await openStill(page);
  const other = await context.newPage();
  await other.goto(project.metadata.otherUrl);
  await expect(shipRow(other, 'Aurora')).toBeVisible();
  await shipRow(other, 'Aurora').getByRole('button').click();
  await expect(shipRow(other, 'Aurora')).toContainText('1 letter');
  await expect(letters(page)).toContainText('The Aurora is at pier 1', { timeout: 10_000 });
  await expect(yourTurn(page)).toContainText('The Marigold waits too');
});
