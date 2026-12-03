import { expect, test } from '@playwright/test'

// Read-only on purpose: locally this runs against dev.db.
test('home page shows the recipe book with a starter recipe', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Recipe Book' })).toBeVisible()
  await expect(page.getByText('Trứng chiên hành lá')).toBeVisible()
})
