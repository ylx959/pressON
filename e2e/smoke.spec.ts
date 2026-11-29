import { expect, test } from '@playwright/test';

test('`/` redirects to /dashboard', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('main')).toBeVisible();
});
