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

test('workshop boards: create, rename, switch layout, filter, delete and undo', async ({ page }) => {
  await page.goto('/workshop');
  await expect(page.getByText('No boards yet.')).toBeVisible();

  // New board opens the canvas with the title ready to edit.
  await page.getByRole('button', { name: 'New board' }).first().click();
  await expect(page).toHaveURL(/\/workshop\/[0-9a-f-]+$/);
  await expect(page.getByRole('toolbar', { name: 'Board tools' })).toBeVisible();
  const name = page.getByRole('textbox', { name: 'Board name' });
  await name.fill('Launch brainstorm');
  await name.press('Enter');
  await expect(page.getByText('Board renamed.')).toBeVisible();

  // Breadcrumb back to the list; the board shows as a private row.
  await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Workshop' }).click();
  const boards = page.getByRole('list', { name: 'Boards' });
  const row = boards.getByRole('listitem').filter({ hasText: 'Launch brainstorm' });
  await expect(row).toContainText('Private');

  // Grid layout is kept in the URL.
  await page.getByRole('radio', { name: 'Grid view' }).click();
  await expect(page).toHaveURL(/layout=grid/);
  await page.getByRole('radio', { name: 'List view' }).click();

  // Search filters, and Clear filters brings everything back.
  await page.getByRole('searchbox', { name: 'Search boards' }).fill('nothing like this');
  await expect(page.getByText('No boards match these filters.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).first().click();
  await expect(row).toBeVisible();

  // Rename from the menu.
  await row.getByRole('button', { name: /More actions/ }).click();
  await page.getByRole('button', { name: 'Rename' }).click();
  await page.getByRole('textbox', { name: 'Board name' }).fill('Launch map');
  await page.getByRole('textbox', { name: 'Board name' }).press('Enter');
  const renamed = boards.getByRole('listitem').filter({ hasText: 'Launch map' });
  await expect(renamed).toBeVisible();

  // Delete takes two clicks; Undo brings it back.
  await renamed.getByRole('button', { name: /More actions/ }).click();
  await page.getByRole('button', { name: 'Delete board', exact: true }).click();
  await page.getByRole('button', { name: /Delete board — click again to confirm/ }).click();
  await expect(page.getByText('No boards yet.')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(renamed).toBeVisible();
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
