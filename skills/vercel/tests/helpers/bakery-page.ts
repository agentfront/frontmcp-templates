import { expect, type Locator, type Page } from '@playwright/test';

export const story = (page: Page) => page.locator('.story');
export const kitchen = (page: Page) => page.locator('#bake');
export const tricks = (page: Page) => page.locator('#tricks');
export const workbench = (page: Page) => page.locator('#tools');
export const bread = (place: Locator) => place.frameLocator('iframe[title="Bread"]');

/** The page with every movement already at its end. */
export async function open(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
}

/** Presses one choice after the other, each when the server answered the one before. */
export async function choose(page: Page, choices: string[]) {
  for (const name of choices) {
    const button = kitchen(page).getByRole('button', { name, exact: true });
    await expect(button).toHaveAttribute('aria-disabled', 'false');
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
  }
}

export const RECIPE_CHOICES = ['540 g', 'Fridge before and after each fold', '1.5 h', '170'];

/** Every error that the browser writes down while a test runs. */
export function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}
