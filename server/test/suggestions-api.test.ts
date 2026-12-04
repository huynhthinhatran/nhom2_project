import request from 'supertest'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/prisma-client.js'

// API contract for GET /api/suggestions (US-03, US-04, US-05 AC4).
type MissingReason = 'missing' | 'expired'

interface SuggestionRecipe {
  id: number
  name: string
  cookTimeMinutes: number | null
  servings: number | null
  steps: string
  isStarter: boolean
  ingredients: { name: string; amount: string }[]
}

interface Suggestion {
  recipe: SuggestionRecipe
  missing: { name: string; reason: MissingReason }[]
  matchedIngredients: { name: string; expiresOn: string }[]
}

// Far-away dates so tests without fake timers do not depend on the real "today".
const FRESH = '2099-12-31'

async function createRecipe(name: string, ingredientNames: string[]): Promise<number> {
  const recipe = await prisma.recipe.create({
    data: {
      name,
      cookTimeMinutes: 10,
      servings: 2,
      steps: '1. Nấu.',
      ingredients: { create: ingredientNames.map((n) => ({ name: n, amount: '1' })) },
    },
  })
  return recipe.id
}

async function addPantryItem(name: string, expiresOn: string): Promise<void> {
  await prisma.pantryItem.create({ data: { name, expiresOn } })
}

async function getSuggestions(): Promise<Suggestion[]> {
  const res = await request(app).get('/api/suggestions')
  expect(res.status).toBe(200)
  expect(Array.isArray(res.body)).toBe(true)
  return res.body as Suggestion[]
}

function findByName(suggestions: Suggestion[], name: string): Suggestion | undefined {
  return suggestions.find((s) => s.recipe.name === name)
}

function names(suggestions: Suggestion[]): string[] {
  return suggestions.map((s) => s.recipe.name)
}

async function cleanUp(): Promise<void> {
  // Keep the 3 starter recipes: recipes-api.test.ts relies on them.
  await prisma.pantryItem.deleteMany()
  await prisma.recipeIngredient.deleteMany({ where: { recipe: { isStarter: false } } })
  await prisma.recipe.deleteMany({ where: { isStarter: false } })
}

beforeEach(cleanUp)

afterEach(() => {
  vi.useRealTimers()
})

afterAll(cleanUp)

describe('GET /api/suggestions – contract', () => {
  it('returns each suggestion as { recipe, missing, matchedIngredients }', async () => {
    const id = await createRecipe('Test trứng luộc', ['trứng'])
    await addPantryItem('trứng', FRESH)

    const suggestion = findByName(await getSuggestions(), 'Test trứng luộc')

    expect(suggestion).toEqual({
      recipe: {
        id,
        name: 'Test trứng luộc',
        cookTimeMinutes: 10,
        servings: 2,
        steps: '1. Nấu.',
        isStarter: false,
        ingredients: [expect.objectContaining({ name: 'trứng', amount: '1' })],
      },
      missing: [],
      matchedIngredients: [{ name: 'trứng', expiresOn: FRESH }],
    })
  })
})

describe('GET /api/suggestions – US-03', () => {
  it('AC1: suggests a recipe using my ingredients and not one using none of them', async () => {
    await createRecipe('Test A trứng cà chua', ['trứng', 'cà chua'])
    await createRecipe('Test B thịt bò', ['thịt bò'])
    await addPantryItem('trứng', FRESH)
    await addPantryItem('cà chua', FRESH)

    const suggestions = await getSuggestions()

    const a = findByName(suggestions, 'Test A trứng cà chua')
    expect(a?.missing).toEqual([])
    expect(names(suggestions)).not.toContain('Test B thịt bò')
  })

  it('AC2: returns [] when the pantry is empty', async () => {
    await createRecipe('Test trứng luộc', ['trứng'])

    expect(await getSuggestions()).toEqual([])
  })

  it('AC2: returns [] when no recipe meets the rules', async () => {
    await createRecipe('Test trứng luộc', ['trứng'])
    await addPantryItem('sữa', FRESH)

    expect(await getSuggestions()).toEqual([])
  })

  it('AC3: suggests a recipe missing one non-basic ingredient, naming what is missing', async () => {
    await createRecipe('Test trứng cà chua', ['trứng', 'cà chua'])
    await addPantryItem('trứng', FRESH)

    const suggestion = findByName(await getSuggestions(), 'Test trứng cà chua')

    expect(suggestion?.missing).toEqual([{ name: 'cà chua', reason: 'missing' }])
    expect(suggestion?.matchedIngredients).toEqual([{ name: 'trứng', expiresOn: FRESH }])
  })

  it('AC4: does not suggest a recipe missing two non-basic ingredients', async () => {
    await createRecipe('Test trứng cà chua hành tây', ['trứng', 'cà chua', 'hành tây'])
    // Positive control: the same pantry with only 1 missing IS suggested, so the endpoint works and
    // the recipe above is hidden because of the "missing 2" rule, not because nothing is ever returned.
    await createRecipe('Test trứng cà chua', ['trứng', 'cà chua'])
    await addPantryItem('trứng', FRESH)

    const suggestions = await getSuggestions()

    expect(names(suggestions)).not.toContain('Test trứng cà chua hành tây')
    expect(findByName(suggestions, 'Test trứng cà chua')?.missing).toEqual([
      { name: 'cà chua', reason: 'missing' },
    ])
  })

  it('AC5: reports an expired ingredient as missing with reason "expired"', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-01T03:00:00Z')) // 01/12/2026 10:00 in Vietnam
    await createRecipe('Test trứng cà chua', ['trứng', 'cà chua'])
    await addPantryItem('trứng', '2026-12-05')
    await addPantryItem('cà chua', '2026-11-30')

    const suggestion = findByName(await getSuggestions(), 'Test trứng cà chua')

    expect(suggestion?.missing).toEqual([{ name: 'cà chua', reason: 'expired' }])
    expect(suggestion?.matchedIngredients).toEqual([{ name: 'trứng', expiresOn: '2026-12-05' }])
  })

  it('AC6: an ingredient expiring today (Vietnam time) is usable', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-30T17:30:00Z')) // 01/12/2026 00:30 in Vietnam
    await createRecipe('Test trứng luộc', ['trứng'])
    await addPantryItem('trứng', '2026-12-01')

    const suggestion = findByName(await getSuggestions(), 'Test trứng luộc')

    expect(suggestion?.missing).toEqual([])
    expect(suggestion?.matchedIngredients).toEqual([{ name: 'trứng', expiresOn: '2026-12-01' }])
  })

  it('AC6: after midnight in Vietnam the same ingredient is expired (even though UTC is still the day before)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-01T18:00:00Z')) // 02/12/2026 01:00 in Vietnam
    await createRecipe('Test trứng luộc', ['trứng'])
    await createRecipe('Test trứng cà chua', ['trứng', 'cà chua'])
    await addPantryItem('trứng', '2026-12-01')
    await addPantryItem('cà chua', '2026-12-10')

    const suggestions = await getSuggestions()

    // Only expired "trứng" left for this recipe: no usable non-basic ingredient.
    expect(names(suggestions)).not.toContain('Test trứng luộc')
    const withTomato = findByName(suggestions, 'Test trứng cà chua')
    expect(withTomato?.missing).toEqual([{ name: 'trứng', reason: 'expired' }])
    expect(withTomato?.matchedIngredients).toEqual([{ name: 'cà chua', expiresOn: '2026-12-10' }])
  })

  it('AC7: matches ignoring case and extra spaces, with the "trứng" = "trứng gà" synonym', async () => {
    await createRecipe('Test trứng gà luộc', ['trứng gà'])
    await addPantryItem('  Trứng  ', FRESH)

    const suggestion = findByName(await getSuggestions(), 'Test trứng gà luộc')

    expect(suggestion?.missing).toEqual([])
    expect(suggestion?.matchedIngredients).toHaveLength(1)
    expect(suggestion?.matchedIngredients[0]?.expiresOn).toBe(FRESH)
  })

  it('AC7: the synonym works in the other direction ("trứng gà" in pantry, "trứng" in recipe)', async () => {
    await createRecipe('Test trứng luộc', ['trứng'])
    await addPantryItem('trứng gà', FRESH)

    const suggestion = findByName(await getSuggestions(), 'Test trứng luộc')

    expect(suggestion?.missing).toEqual([])
    expect(suggestion?.matchedIngredients).toHaveLength(1)
  })

  it('AC7: matches after Unicode normalization (NFD vs NFC) and collapses inner extra spaces', async () => {
    await createRecipe('Test cà chua', ['cà chua'.normalize('NFC')])
    await addPantryItem('CÀ   CHUA'.normalize('NFD'), FRESH)

    const suggestion = findByName(await getSuggestions(), 'Test cà chua')

    expect(suggestion?.missing).toEqual([])
    expect(suggestion?.matchedIngredients).toHaveLength(1)
    expect(suggestion?.matchedIngredients[0]?.expiresOn).toBe(FRESH)
  })

  it('AC8: no partial match ("cà" ≠ "cà chua") and accents are kept ("bơ" ≠ "bò")', async () => {
    await createRecipe('Test cà chua', ['cà chua'])
    await createRecipe('Test bò', ['bò'])
    await addPantryItem('cà', FRESH)
    await addPantryItem('bơ', FRESH)

    expect(await getSuggestions()).toEqual([])

    // Positive control: once "trứng" is added, recipes ARE suggested, and "cà chua" / "bò" are still
    // reported as missing, so "cà" and "bơ" were really not matched to them.
    await createRecipe('Test trứng cà chua', ['trứng', 'cà chua'])
    await createRecipe('Test trứng bò', ['trứng', 'bò'])
    await addPantryItem('trứng', FRESH)

    const suggestions = await getSuggestions()

    const withTomato = findByName(suggestions, 'Test trứng cà chua')
    expect(withTomato?.missing).toEqual([{ name: 'cà chua', reason: 'missing' }])
    expect(withTomato?.matchedIngredients).toEqual([{ name: 'trứng', expiresOn: FRESH }])
    const withBeef = findByName(suggestions, 'Test trứng bò')
    expect(withBeef?.missing).toEqual([{ name: 'bò', reason: 'missing' }])
    expect(withBeef?.matchedIngredients).toEqual([{ name: 'trứng', expiresOn: FRESH }])
    expect(names(suggestions)).not.toContain('Test cà chua')
    expect(names(suggestions)).not.toContain('Test bò')
  })

  it('AC9: basics never count as missing', async () => {
    await createRecipe('Test trứng muối', ['trứng', 'muối'])
    await createRecipe('Test trứng đủ gia vị', [
      'trứng',
      'muối',
      'đường',
      'dầu ăn',
      'nước mắm',
      'tiêu',
      'gạo',
    ])
    await createRecipe('Test trứng Muối hoa', ['trứng', '  Muối  '])
    await addPantryItem('trứng', FRESH)

    const suggestions = await getSuggestions()

    expect(findByName(suggestions, 'Test trứng muối')?.missing).toEqual([])
    expect(findByName(suggestions, 'Test trứng đủ gia vị')?.missing).toEqual([])
    expect(findByName(suggestions, 'Test trứng Muối hoa')?.missing).toEqual([])
  })

  it('AC9: having only a basic does not suggest a recipe', async () => {
    await createRecipe('Test cơm muối', ['gạo', 'muối'])
    await createRecipe('Test cà rốt muối', ['cà rốt', 'muối'])
    await addPantryItem('muối', FRESH)
    await addPantryItem('gạo', FRESH)

    expect(await getSuggestions()).toEqual([])
  })

  it('Rule 2: an ingredient listed twice uses the earliest unexpired date', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-01T03:00:00Z')) // 01/12/2026 10:00 in Vietnam
    await createRecipe('Test trứng luộc', ['trứng'])
    await addPantryItem('trứng', '2026-11-30') // expired
    await addPantryItem('trứng', '2026-12-07')
    await addPantryItem('trứng', '2026-12-03') // earliest unexpired

    const suggestion = findByName(await getSuggestions(), 'Test trứng luộc')

    expect(suggestion?.missing).toEqual([])
    expect(suggestion?.matchedIngredients).toEqual([{ name: 'trứng', expiresOn: '2026-12-03' }])
  })
})

describe('GET /api/suggestions – US-05 AC4 (starter recipes)', () => {
  it('suggests starter recipes that meet the US-03 rules, like my own recipes', async () => {
    await addPantryItem('trứng', FRESH)
    await addPantryItem('hành lá', FRESH)

    const suggestions = await getSuggestions()

    // Needs trứng, hành lá + basics → complete.
    const fried = findByName(suggestions, 'Trứng chiên hành lá')
    expect(fried?.recipe.isStarter).toBe(true)
    expect(fried?.missing).toEqual([])
    // Needs cà chua, trứng, hành lá + muối → missing only cà chua.
    const soup = findByName(suggestions, 'Canh cà chua trứng')
    expect(soup?.recipe.isStarter).toBe(true)
    expect(soup?.missing).toEqual([{ name: 'cà chua', reason: 'missing' }])
    // Needs thịt bò, hành tây, tỏi → none of mine.
    expect(names(suggestions)).not.toContain('Bò xào hành tây')
  })
})
