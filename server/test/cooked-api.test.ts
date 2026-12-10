// US-06 acceptance tests for POST /api/recipes/:id/cooked (written before the implementation).
// Contract is described in docs/notes/us-06.md.
import request from 'supertest'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/prisma-client.js'
import { BASICS, matchKey } from '../src/services/suggestion-rules.js'

interface PantryItem {
  id: number
  name: string
  expiresOn: string
}

interface CookedResult {
  removed: PantryItem[]
}

// 01/12/2026 09:00 in Vietnam (UTC+7).
const TODAY_IN_VIETNAM = new Date('2026-12-01T09:00:00+07:00')

async function addPantryItem(name: string, expiresOn: string): Promise<number> {
  const res = await request(app).post('/api/pantry-items').send({ name, expiresOn })
  expect(res.status).toBe(201)
  return (res.body as { id: number }).id
}

async function addRecipe(name: string, ingredientNames: string[]): Promise<number> {
  const res = await request(app)
    .post('/api/recipes')
    .send({ name, steps: 'Cook it.', ingredients: ingredientNames.map((n) => ({ name: n })) })
  expect(res.status).toBe(201)
  return (res.body as { id: number }).id
}

async function cooked(recipeId: number | string) {
  return request(app).post(`/api/recipes/${recipeId}/cooked`).send({})
}

async function pantryNames(): Promise<string[]> {
  const items = await prisma.pantryItem.findMany({ orderBy: { id: 'asc' } })
  return items.map((i) => `${i.name} ${i.expiresOn}`)
}

describe('US-06 – I cooked this (POST /api/recipes/:id/cooked)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(TODAY_IN_VIETNAM)
  })

  afterEach(async () => {
    vi.useRealTimers()
    await prisma.pantryItem.deleteMany()
    await prisma.recipe.deleteMany({ where: { isStarter: false } })
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('AC1: removes the ingredients the recipe uses and leaves basics alone', async () => {
    await addPantryItem('trứng', '2026-12-05')
    await addPantryItem('cà chua', '2026-12-03')
    await addPantryItem('muối', '2026-12-31')
    await addPantryItem('thịt bò', '2026-12-04')
    const id = await addRecipe('Trứng xào cà chua', ['trứng', 'cà chua', 'muối'])

    const res = await cooked(id)

    expect(res.status).toBe(200)
    const body = res.body as CookedResult
    expect(body.removed.map((i) => i.name).sort()).toEqual(['cà chua', 'trứng'])
    expect(await pantryNames()).toEqual(['muối 2026-12-31', 'thịt bò 2026-12-04'])
  })

  it('AC2: with two items of the same ingredient, removes only the earliest usable one', async () => {
    await addPantryItem('trứng', '2026-12-06')
    await addPantryItem('trứng', '2026-12-03')
    const id = await addRecipe('Trứng chiên', ['trứng'])

    const res = await cooked(id)

    expect(res.status).toBe(200)
    expect((res.body as CookedResult).removed).toEqual([
      expect.objectContaining({ name: 'trứng', expiresOn: '2026-12-03' }),
    ])
    expect(await pantryNames()).toEqual(['trứng 2026-12-06'])
  })

  it('AC2: matches names the same way as suggestions (case, spaces, synonyms)', async () => {
    await addPantryItem('  Trứng  ', '2026-12-05')
    const id = await addRecipe('Trứng chiên', ['trứng gà'])

    const res = await cooked(id)

    expect(res.status).toBe(200)
    expect((res.body as CookedResult).removed).toHaveLength(1)
    expect(await pantryNames()).toEqual([])
  })

  it('AC3: does not remove an expired item, removes the usable one with the same name', async () => {
    await addPantryItem('trứng', '2026-12-05')
    await addPantryItem('cà chua', '2026-11-30')
    await addPantryItem('cà chua', '2026-12-04')
    const id = await addRecipe('Trứng xào cà chua', ['trứng', 'cà chua'])

    const res = await cooked(id)

    expect(res.status).toBe(200)
    expect((res.body as CookedResult).removed.map((i) => `${i.name} ${i.expiresOn}`).sort()).toEqual([
      'cà chua 2026-12-04',
      'trứng 2026-12-05',
    ])
    expect(await pantryNames()).toEqual(['cà chua 2026-11-30'])
  })

  it('AC3: an item that expires today is still usable and is removed', async () => {
    await addPantryItem('trứng', '2026-12-01')
    const id = await addRecipe('Trứng chiên', ['trứng'])

    const res = await cooked(id)

    expect(res.status).toBe(200)
    expect((res.body as CookedResult).removed).toHaveLength(1)
    expect(await pantryNames()).toEqual([])
  })

  it('AC3: "today" is the date in Vietnam, not UTC (00:30 on 02/12 in Vietnam is still 01/12 in UTC)', async () => {
    vi.setSystemTime(new Date('2026-12-02T00:30:00+07:00'))
    await addPantryItem('trứng', '2026-12-01')
    const id = await addRecipe('Trứng chiên', ['trứng'])

    const res = await cooked(id)

    // In Vietnam the egg expired yesterday, so the recipe cannot be cooked (AC6).
    expect(res.status).toBe(400)
    expect(await pantryNames()).toEqual(['trứng 2026-12-01'])
  })

  it('AC2: two items with the same name and the same earliest date – only one is removed', async () => {
    await addPantryItem('trứng', '2026-12-03')
    await addPantryItem('trứng', '2026-12-03')
    const id = await addRecipe('Trứng chiên', ['trứng'])

    const res = await cooked(id)

    expect(res.status).toBe(200)
    expect((res.body as CookedResult).removed).toHaveLength(1)
    expect(await pantryNames()).toEqual(['trứng 2026-12-03'])
  })

  it('works for starter recipes (cooking does not change the recipe)', async () => {
    const starter = await prisma.recipe.findFirst({
      where: { isStarter: true },
      include: { ingredients: true },
    })
    expect(starter).not.toBeNull()
    const basicKeys = new Set(BASICS.map(matchKey))
    const needed = (starter?.ingredients ?? [])
      .map((i) => i.name)
      .filter((name) => !basicKeys.has(matchKey(name)))
    expect(needed.length).toBeGreaterThan(0)
    for (const name of needed) await addPantryItem(name, '2026-12-05')

    const res = await cooked(starter?.id ?? 0)

    expect(res.status).toBe(200)
    expect((res.body as CookedResult).removed.map((i) => i.name).sort()).toEqual([...needed].sort())
    expect(await pantryNames()).toEqual([])
    expect(await prisma.recipe.count({ where: { id: starter?.id } })).toBe(1)
  })

  it('AC4: unknown recipe id returns 404 and removes nothing', async () => {
    await addPantryItem('trứng', '2026-12-05')

    const res = await cooked(999999)

    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Recipe not found' })
    expect(await pantryNames()).toEqual(['trứng 2026-12-05'])
  })

  it('AC4: a non-numeric id returns 404', async () => {
    const res = await cooked('abc')
    expect(res.status).toBe(404)
  })

  it('AC6: a recipe that misses one ingredient returns 400 and removes nothing', async () => {
    await addPantryItem('thịt bò', '2026-12-05')
    await addPantryItem('hành', '2026-12-04')
    const id = await addRecipe('Phở bò', ['thịt bò', 'hành', 'bánh phở'])

    const res = await cooked(id)

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ error: 'Cannot mark as cooked: missing bánh phở' })
    expect(await pantryNames()).toEqual(['thịt bò 2026-12-05', 'hành 2026-12-04'])
  })

  it('AC6: an ingredient that is only expired counts as missing', async () => {
    await addPantryItem('trứng', '2026-12-05')
    await addPantryItem('cà chua', '2026-11-30')
    const id = await addRecipe('Trứng xào cà chua', ['trứng', 'cà chua'])

    const res = await cooked(id)

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ error: 'Cannot mark as cooked: missing cà chua' })
    expect(await pantryNames()).toEqual(['trứng 2026-12-05', 'cà chua 2026-11-30'])
  })

  it('a recipe that only needs basics returns an empty list', async () => {
    await addPantryItem('muối', '2026-12-05')
    const id = await addRecipe('Cơm trắng', ['gạo', 'muối'])

    const res = await cooked(id)

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ removed: [] })
    expect(await pantryNames()).toEqual(['muối 2026-12-05'])
  })

  // AI review finding 1 (Lab 08): a form on another website could call this endpoint.
  it('rejects a cross-site HTML form post (CSRF) with 415 and removes nothing', async () => {
    await addPantryItem('trứng', '2026-12-05')
    const id = await addRecipe('Trứng chiên', ['trứng'])

    const res = await request(app)
      .post(`/api/recipes/${id}/cooked`)
      .set('Origin', 'https://evil.example')
      .set('Content-Type', 'application/x-www-form-urlencoded')
      .send('x=1')

    expect(res.status).toBe(415)
    expect(res.body).toEqual({ error: 'Content-Type must be application/json' })
    expect(await pantryNames()).toEqual(['trứng 2026-12-05'])
  })

  it('rejects a post without a body with 415', async () => {
    const id = await addRecipe('Trứng chiên', ['trứng'])

    const res = await request(app).post(`/api/recipes/${id}/cooked`)

    expect(res.status).toBe(415)
  })
})
