// US-04 acceptance tests (written before the implementation – they must fail first).
// GET /api/suggestions keeps the US-03 response shape; US-04 decides the ORDER of the array.
// Test data is chosen so that ordering by id (creation order) or by name alone gives the wrong answer.
import request from 'supertest'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/prisma-client.js'

// Only the fields these tests read (full shape: docs/notes/us-03.md).
interface Suggestion {
  recipeId: number
  name: string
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

// Names of this test's recipes, in the order the API returns them (starter recipes are ignored).
async function orderOf(recipeIds: number[]): Promise<string[]> {
  const res = await request(app).get('/api/suggestions')
  expect(res.status).toBe(200)
  const suggestions = res.body as Suggestion[]
  const ours = suggestions.filter((s) => recipeIds.includes(s.recipeId))
  expect(ours).toHaveLength(recipeIds.length)
  return ours.map((s) => s.name)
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

describe('GET /api/suggestions – US-04 order', () => {
  it('AC1: the recipe using the ingredient that expires sooner comes first', async () => {
    await addPantryItem('trứng', '2026-12-02') // 1 day
    await addPantryItem('thịt bò', '2026-12-06') // 5 days
    const usesBeef = await addRecipe('Bò lúc lắc', ['thịt bò']) // created first, name first
    const usesEgg = await addRecipe('Trứng luộc', ['trứng'])

    expect(await orderOf([usesBeef, usesEgg])).toEqual(['Trứng luộc', 'Bò lúc lắc'])
  })

  it('AC3: complete recipes first, then by dates, then more dates first – order R, S, P, Q', async () => {
    await addPantryItem('tôm', '2026-12-05')
    await addPantryItem('trứng', '2026-12-02')
    await addPantryItem('cà chua', '2026-12-03')
    await addPantryItem('đậu phụ', '2026-12-02')
    const p = await addRecipe('P', ['tôm']) // 0 missing, 05/12
    const q = await addRecipe('Q', ['đậu phụ', 'hành tây']) // 1 missing, 02/12
    const r = await addRecipe('R', ['trứng', 'cà chua']) // 0 missing, 02/12 + 03/12
    const s = await addRecipe('S', ['đậu phụ']) // 0 missing, 02/12

    expect(await orderOf([p, q, r, s])).toEqual(['R', 'S', 'P', 'Q'])
  })

  it('AC4: same expiry dates – the recipe name decides ("Canh trứng" before "Trứng chiên")', async () => {
    await addPantryItem('trứng', '2026-12-03')
    const friedEgg = await addRecipe('Trứng chiên', ['trứng']) // created first
    const eggSoup = await addRecipe('Canh trứng', ['trứng'])

    expect(await orderOf([friedEgg, eggSoup])).toEqual(['Canh trứng', 'Trứng chiên'])
  })
})

describe('GET /api/suggestions – US-04 order rules not covered by one AC', () => {
  it('when the first dates are equal, the next date decides', async () => {
    await addPantryItem('trứng', '2026-12-02')
    await addPantryItem('thịt bò', '2026-12-06')
    await addPantryItem('cà chua', '2026-12-04')
    const later = await addRecipe('Bò xào trứng', ['trứng', 'thịt bò']) // 02/12, 06/12
    const sooner = await addRecipe('Trứng xào cà chua', ['trứng', 'cà chua']) // 02/12, 04/12

    expect(await orderOf([later, sooner])).toEqual(['Trứng xào cà chua', 'Bò xào trứng'])
  })

  it('when all shared dates are equal, the recipe with more dates comes first', async () => {
    await addPantryItem('trứng', '2026-12-02')
    await addPantryItem('hành lá', '2026-12-09')
    const fewer = await addRecipe('Bánh trứng', ['trứng']) // 02/12
    const more = await addRecipe('Trứng chiên hành', ['trứng', 'hành lá']) // 02/12, 09/12

    expect(await orderOf([fewer, more])).toEqual(['Trứng chiên hành', 'Bánh trứng'])
  })

  it('recipes missing one ingredient are ordered by their dates too', async () => {
    await addPantryItem('thịt bò', '2026-12-06')
    await addPantryItem('trứng', '2026-12-02')
    const beef = await addRecipe('Bò nấu đậu', ['thịt bò', 'đậu cove']) // missing 1, 06/12
    const egg = await addRecipe('Trứng hấp nấm', ['trứng', 'nấm']) // missing 1, 02/12

    expect(await orderOf([beef, egg])).toEqual(['Trứng hấp nấm', 'Bò nấu đậu'])
  })

  it('a duplicated ingredient counts with its earliest unexpired date (US-03 rule 2)', async () => {
    await addPantryItem('thịt bò', '2026-12-08')
    await addPantryItem('thịt bò', '2026-12-02')
    await addPantryItem('trứng', '2026-12-03')
    const egg = await addRecipe('Trứng ốp la', ['trứng']) // 03/12
    const beef = await addRecipe('Bò nướng lá lốt', ['thịt bò']) // 02/12 (not 08/12)

    expect(await orderOf([egg, beef])).toEqual(['Bò nướng lá lốt', 'Trứng ốp la'])
  })
})
