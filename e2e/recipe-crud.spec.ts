import { expect, test } from '@playwright/test'

// Main user flow (US-01): create a recipe → see it in the list → delete it.
// Locally this runs against dev.db, so the test deletes what it creates.
test('create a recipe, see it in the list, then delete it', async ({ page }) => {
  const name = `E2E trứng hấp ${Date.now()}`

  await page.goto('/')
  await page.getByRole('button', { name: 'New recipe' }).click()

  await page.getByLabel('Name', { exact: true }).fill(name)
  await page.getByLabel('Ingredient name').fill('trứng')
  await page.getByLabel('Ingredient amount').fill('2 quả')
  await page.getByLabel('Steps').fill('Hấp trứng 10 phút.')
  await page.getByRole('button', { name: 'Save' }).click()

  const row = page.getByRole('listitem').filter({ hasText: name })
  await expect(row).toBeVisible()

  // Reload: the recipe must come from the server, not only from page state.
  await page.reload()
  await expect(row).toBeVisible()

  page.once('dialog', (dialog) => void dialog.accept())
  await row.getByRole('button', { name: 'Delete' }).click()

  await expect(row).toHaveCount(0)
  await page.reload()
  await expect(page.getByText(name)).toHaveCount(0)
})
