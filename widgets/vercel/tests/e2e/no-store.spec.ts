import { expect } from '@playwright/test';

import { hold, map, openStill, pick, story, test } from '../helpers/theater-page';

test('a deployment without a store says so, shows the map, and holds nothing', async ({ page }) => {
  await openStill(page);
  await expect(page.getByRole('alert').first()).toContainText('This deployment has no store yet.');
  await pick(story(page), 'D6');
  await hold(story(page));
  await expect(map(story(page)).getByRole('status')).toContainText('has no store');
  await expect(map(story(page)).getByRole('button', { name: 'Give back' })).toHaveCount(0);
});
