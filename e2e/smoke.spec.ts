import { expect, test } from '@playwright/test';

test('`/` redirects to /overview', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/overview$/);
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
});

for (const [path, heading] of [
  ['/overview', "What's most worth doing now"],
  ['/projects', 'Projects'],
  ['/calendar', /–/],
  ['/analytics', 'How your work is going'],
  ['/settings', 'Settings'],
] as const) {
  test(`${path} renders`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  });
}

test('/workshop renders the board scaffold', async ({ page }) => {
  await page.goto('/workshop');
  await expect(page.getByRole('toolbar', { name: 'Board tools' })).toBeVisible();
});

test('a new task becomes the recommendation and can be completed', async ({ page }) => {
  await page.goto('/overview');
  await expect(page.getByText('No tasks yet.')).toBeVisible();
  await page.keyboard.press('n');
  const dialog = page.getByRole('dialog', { name: 'New task' });
  await dialog.getByLabel('Title').fill('Write launch plan');
  await dialog.getByText('Important · Urgent', { exact: true }).click();
  await dialog.getByLabel('Estimate (minutes)').fill('45');
  await dialog.getByRole('button', { name: 'Add task' }).click();

  const now = page.getByRole('region', { name: 'Write launch plan' });
  await expect(now).toBeVisible();
  await expect(now.getByText('Do this now')).toBeVisible();
  await now.getByRole('button', { name: 'Complete' }).click();
  await expect(page.getByText('Marked complete.')).toBeVisible();
  await expect(page.getByText('Nothing is ready to do right now.')).toBeVisible();

  // Persisted in IndexedDB across reloads.
  await page.goto('/overview?view=all');
  await expect(page.getByText('Write launch plan')).toBeVisible();
});

test('projects can be created and hold tasks', async ({ page }) => {
  await page.goto('/projects');
  await page.getByRole('button', { name: 'New project' }).first().click();
  await page.getByRole('dialog', { name: 'New project' }).getByLabel('Name').fill('Launch');
  await page.getByRole('button', { name: 'Create project' }).click();
  await page.getByRole('link', { name: /Launch/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Launch' })).toBeVisible();
  await expect(page.getByText('No tasks in this project yet.')).toBeVisible();
});

test('deleting takes two clicks: the trash icon, then Delete', async ({ page }) => {
  await page.goto('/overview');
  await expect(page.getByText('No tasks yet.')).toBeVisible();
  await page.keyboard.press('n');
  const dialog = page.getByRole('dialog', { name: 'New task' });
  await dialog.getByLabel('Title').fill('Throwaway task');
  await dialog.getByText('Important · Urgent', { exact: true }).click();
  await dialog.getByRole('button', { name: 'Add task' }).click();
  await expect(dialog).toBeHidden();

  await page.goto('/overview?view=all');
  await page.getByText('Throwaway task').click();
  const editor = page.getByRole('dialog', { name: 'Edit task' });

  // First click only expands the trash icon into a Delete button.
  await editor.getByRole('button', { name: 'Delete task' }).click();
  const confirm = editor.getByRole('button', { name: /Delete task — click again to confirm/ });
  await expect(confirm).toContainText('Delete');
  await expect(editor).toBeVisible();

  // Esc folds it back without closing the editor.
  await page.keyboard.press('Escape');
  await expect(editor.getByRole('button', { name: 'Delete task', exact: true })).toBeVisible();
  await expect(editor).toBeVisible();

  // Second click deletes.
  await editor.getByRole('button', { name: 'Delete task', exact: true }).click();
  await confirm.click();
  await expect(page.getByText('Moved to trash.')).toBeVisible();
  await expect(editor).toBeHidden();
});
