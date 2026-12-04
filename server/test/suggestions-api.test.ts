// US-03 acceptance tests (written before the implementation – they must fail first).
// Contract for GET /api/suggestions is described in docs/notes/us-03.md.
// Ordering (US-04) is NOT tested here.
import request from 'supertest'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/prisma-client.js'

interface Suggestion {
  recipeId: number
  name: string
  isStarter: boolean
  complete: boolean
  missing: { name: string; reason: 'not-available' | 'expired' } | null
  uses: { name: string; expiresOn: string }[]
}

// 01/12/2026 09:00 in Vietnam (UTC+7), the "today" used by the PRD examples.
const TODAY_IN_VIETNAM = new Date('2026-12-01T09:00:00+07:00')

async function addPantryItem(name: string, expiresOn: string): Promise<void> {
  const res = await request(app).post('/api/pantry-items').send({ name, expiresOn })
  expect(res.status).toBe(201)
}

async function addRecipe(name: string, ingredientNames: string[]): Promise<number> {
  const res = await request(app)
    .post('/api/recipes')
    .send({ name, steps: 'Cook it.', ingredients: ingredientNames.map((n) => ({ name: n })) })
  expect(res.status).toBe(201)
  return (res.body as { id: number }).id
}

async function getSuggestions(): Promise<Suggestion[]> {
  const res = await request(app).get('/api/suggestions')
  expect(res.status).toBe(200)
  expect(Array.isArray(res.body)).toBe(true)
  return res.body as Suggestion[]
}

function findById(suggestions: Suggestion[], recipeId: number): Suggestion | undefined {
  return suggestions.find((s) => s.recipeId === recipeId)
}

async function removeTestData(): Promise<void> {
  // Starter recipes come from a migration and stay; everything a test adds is removed.
  await prisma.pantryItem.deleteMany()
  await prisma.recipe.deleteMany({ where: { isStarter: false } })
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(TODAY_IN_VIETNAM)
  await removeTestData()
})

afterEach(() => {
  vi.useRealTimers()
})

afterAll(async () => {
  await removeTestData()
})

describe('GET /api/suggestions – US-03', () => {
  it('AC1: suggests a recipe that uses my ingredients and hides one that uses none of them', async () => {
    await addPantryItem('trứng', '2026-12-05')
    await addPantryItem('cà chua', '2026-12-05')
    const recipeA = await addRecipe('Recipe A', ['trứng', 'cà chua'])
    const recipeB = await addRecipe('Recipe B', ['thịt bò'])

    const suggestions = await getSuggestions()

    expect(findById(suggestions, recipeA)).toMatchObject({
      name: 'Recipe A',
      complete: true,
      missing: null,
    })
    expect(findById(suggestions, recipeB)).toBeUndefined()
  })

  it('AC2: returns an empty list when no recipe meets the rules', async () => {
    // No recipe (starter or own) uses "cá thu".
    await addPantryItem('cá thu', '2026-12-05')
    await addRecipe('Bò lúc lắc', ['thịt bò'])

    expect(await getSuggestions()).toEqual([])
  })

  it('AC3: suggests a recipe missing one ingredient, with a note that names it', async () => {
    await addPantryItem('trứng', '2026-12-05')
    const recipe = await addRecipe('Trứng xào cà chua', ['trứng', 'cà chua'])

    expect(findById(await getSuggestions(), recipe)).toMatchObject({
      complete: false,
      missing: { name: 'cà chua', reason: 'not-available' },
    })
  })

  it('AC4: does not suggest a recipe missing two ingredients', async () => {
    await addPantryItem('trứng', '2026-12-05')
    const recipe = await addRecipe('Trứng xào', ['trứng', 'cà chua', 'hành tây'])

    expect(findById(await getSuggestions(), recipe)).toBeUndefined()
  })

  it('AC5: an expired ingredient counts as missing, with the reason "expired"', async () => {
    await addPantryItem('trứng', '2026-12-05')
    await addPantryItem('cà chua', '2026-11-30')
    const recipe = await addRecipe('Trứng xào cà chua', ['trứng', 'cà chua'])

    expect(findById(await getSuggestions(), recipe)).toMatchObject({
      complete: false,
      missing: { name: 'cà chua', reason: 'expired' },
    })
  })

  it('AC6: an ingredient that expires today is still usable', async () => {
    await addPantryItem('trứng', '2026-12-01')
    const recipe = await addRecipe('Trứng luộc', ['trứng'])

    expect(findById(await getSuggestions(), recipe)).toMatchObject({ complete: true, missing: null })
  })

  it('AC7: ignores case and extra spaces, and matches team synonyms ("trứng" = "trứng gà")', async () => {
    await addPantryItem('  Trứng  ', '2026-12-05')
    const recipe = await addRecipe('Trứng gà luộc', ['trứng gà'])

    expect(findById(await getSuggestions(), recipe)).toMatchObject({ complete: true, missing: null })
  })

  it('AC7 (Unicode): the same word typed in a different Unicode form still matches', async () => {
    // Some keyboards send "ứ" as "u" + combining marks (NFD); recipes are usually NFC.
    await addPantryItem('trứng'.normalize('NFD'), '2026-12-05')
    const recipe = await addRecipe('Trứng hấp', ['trứng'.normalize('NFC')])

    expect(findById(await getSuggestions(), recipe)).toMatchObject({ complete: true })
  })

  it('AC8: no partial matches ("cà" ≠ "cà chua", "bơ" ≠ "bò")', async () => {
    await addPantryItem('cà', '2026-12-05')
    await addPantryItem('bơ', '2026-12-05')
    const withTomato = await addRecipe('Canh cà chua', ['cà chua'])
    const withBeef = await addRecipe('Bò nướng', ['bò'])

    const suggestions = await getSuggestions()

    expect(findById(suggestions, withTomato)).toBeUndefined()
    expect(findById(suggestions, withBeef)).toBeUndefined()
  })

  it('AC9: basics such as "muối" are always available and never missing', async () => {
    await addPantryItem('trứng', '2026-12-05')
    const recipe = await addRecipe('Trứng rang muối', ['trứng', 'muối'])

    expect(findById(await getSuggestions(), recipe)).toMatchObject({ complete: true, missing: null })
  })
})

describe('GET /api/suggestions – US-03 rules not covered by one AC', () => {
  it('rule 1: "today" is the date in Vietnam, not in UTC', async () => {
    // 30/11/2026 18:00 UTC is already 01/12/2026 01:00 in Vietnam, so an item that
    // expired on 30/11 is no longer usable.
    vi.setSystemTime(new Date('2026-11-30T18:00:00Z'))
    await addPantryItem('trứng', '2026-11-30')
    const recipe = await addRecipe('Trứng ốp la', ['trứng'])

    expect(findById(await getSuggestions(), recipe)).toBeUndefined()
  })

  it('rule 2: the same ingredient listed twice uses the earliest unexpired date', async () => {
    await addPantryItem('trứng', '2026-11-29') // expired
    await addPantryItem('trứng', '2026-12-04')
    await addPantryItem('trứng', '2026-12-02')
    const recipe = await addRecipe('Trứng chiên', ['trứng'])

    expect(findById(await getSuggestions(), recipe)?.uses).toEqual([
      { name: 'trứng', expiresOn: '2026-12-02' },
    ])
  })

  it('rule 4: a recipe that uses only basics is not suggested', async () => {
    await addPantryItem('trứng', '2026-12-05')
    const recipe = await addRecipe('Nước chấm', ['nước mắm', 'đường'])

    expect(findById(await getSuggestions(), recipe)).toBeUndefined()
  })

  it('matching keeps accents ("trung" ≠ "trứng")', async () => {
    await addPantryItem('trung', '2026-12-05')
    const recipe = await addRecipe('Trứng hấp', ['trứng'])

    expect(findById(await getSuggestions(), recipe)).toBeUndefined()
  })

  it('US-05 AC4: a starter recipe is suggested like my own recipes', async () => {
    // Starter "Canh cà chua trứng" needs cà chua, trứng, hành lá, muối (basic).
    await addPantryItem('cà chua', '2026-12-05')
    await addPantryItem('trứng', '2026-12-05')
    await addPantryItem('hành lá', '2026-12-05')

    const starter = (await getSuggestions()).find((s) => s.name === 'Canh cà chua trứng')

    expect(starter).toMatchObject({ isStarter: true, complete: true, missing: null })
  })
})
