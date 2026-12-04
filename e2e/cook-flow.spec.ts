import { expect, test, type APIRequestContext, type Page } from '@playwright/test'

// Full flow: US-01 (create recipe) -> US-02 (add ingredient) -> US-03 (suggested) -> delete both.
// Locally this runs against dev.db, so every name carries a unique tag and afterEach removes
// anything with that tag through the API, even if the test fails halfway.

const tag = String(Date.now())
const recipeName = `E2E recipe ${tag}`
const ingredientName = `e2e-ing-${tag}`

// A date `days` after today in Vietnam, as YYYY-MM-DD (the value an <input type="date"> takes).
function vietnamDatePlus(days: number): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(Date.now() + days * 24 * 60 * 60 * 1000))
}

function toDisplayDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-')
  return `${day}/${month}/${year}`
}

async function openTab(page: Page, name: 'Recipes' | 'My Ingredients' | 'Suggestions'): Promise<void> {
  await page.getByRole('navigation').getByRole('button', { name, exact: true }).click()
}

function row(page: Page, text: string) {
  return page.getByRole('listitem').filter({ hasText: text })
}

async function deleteTagged(request: APIRequestContext, path: string): Promise<void> {
  const res = await request.get(path)
  if (!res.ok()) return
  const items = (await res.json()) as { id: number; name: string; isStarter?: boolean }[]
  for (const item of items) {
    if (item.name.includes(tag) && item.isStarter !== true) {
      await request.delete(`${path}/${item.id}`)
    }
  }
}

test.afterEach(async ({ request }) => {
  await deleteTagged(request, '/api/pantry-items')
  await deleteTagged(request, '/api/recipes')
})

test('create a recipe and an ingredient, see the suggestion, then delete both', async ({ page }) => {
  const expiresOn = vietnamDatePlus(7)
  // Accept the "Delete ...?" confirm dialogs.
  page.on('dialog', (dialog) => void dialog.accept())

  await page.goto('/')

  await test.step('US-01: create a recipe', async () => {
    await openTab(page, 'Recipes')
    await page.getByRole('button', { name: 'New recipe' }).click()
    await page.getByLabel('Name', { exact: true }).fill(recipeName)
    await page.getByLabel('Ingredient name').first().fill(ingredientName)
    await page.getByLabel('Ingredient amount').first().fill('2 quả')
    await page.getByLabel('Steps').fill('1. Nấu thử cho E2E.')
    await page.getByRole('button', { name: 'Save' }).click()

    await expect(row(page, recipeName)).toBeVisible()
  })

  await test.step('US-02: add the ingredient with an expiry date', async () => {
    await openTab(page, 'My Ingredients')
    await page.getByLabel('Name', { exact: true }).fill(ingredientName)
    await page.getByLabel('Expiry date').fill(expiresOn)
    await page.getByRole('button', { name: 'Add ingredient' }).click()

    const item = row(page, ingredientName)
    await expect(item).toBeVisible()
    await expect(item).toContainText(`Expires ${toDisplayDate(expiresOn)}`)
  })

  await test.step('US-03: the recipe is suggested as complete', async () => {
    await openTab(page, 'Suggestions')

    const suggestion = row(page, recipeName)
    await expect(suggestion).toBeVisible()
    await expect(suggestion).toContainText('Complete')
  })

  await test.step('delete the ingredient and the recipe', async () => {
    await openTab(page, 'My Ingredients')
    await row(page, ingredientName).getByRole('button', { name: 'Delete' }).click()
    await expect(row(page, ingredientName)).toHaveCount(0)

    await openTab(page, 'Recipes')
    await row(page, recipeName).getByRole('button', { name: 'Delete' }).click()
    await expect(row(page, recipeName)).toHaveCount(0)
  })

  await test.step('after reload, both are gone everywhere', async () => {
    await page.reload()

    await openTab(page, 'Recipes')
    // Wait for the list to load (a starter recipe is always there) before checking absence.
    await expect(row(page, 'Trứng chiên hành lá')).toBeVisible()
    await expect(row(page, recipeName)).toHaveCount(0)

    await openTab(page, 'My Ingredients')
    await expect(page.getByText('Loading…')).toHaveCount(0)
    await expect(row(page, ingredientName)).toHaveCount(0)

    await openTab(page, 'Suggestions')
    await expect(page.getByText('Loading…')).toHaveCount(0)
    await expect(row(page, recipeName)).toHaveCount(0)
  })
})
