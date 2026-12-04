import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/prisma-client.js'

describe('GET /api/recipes', () => {
  it('returns the 3 starter recipes on a fresh database', async () => {
    const res = await request(app).get('/api/recipes')

    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(3)
    for (const recipe of res.body as { isStarter: boolean }[]) {
      expect(recipe.isStarter).toBe(true)
    }
  })
})

// ---------------------------------------------------------------------------
// US-01 (manage recipes) and US-05 AC3 (starter recipes are read-only)
// ---------------------------------------------------------------------------

interface RecipeBody {
  id: number
  name: string
  cookTimeMinutes: number | null
  servings: number | null
  steps: string
  isStarter: boolean
  ingredients: { id: number; recipeId: number; name: string; amount: string }[]
}

const UNKNOWN_ID = 999999

function validRecipe(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Trứng xào cà chua',
    cookTimeMinutes: 15,
    servings: 2,
    ingredients: [
      { name: 'trứng', amount: '3 quả' },
      { name: 'cà chua', amount: '2 quả' },
      { name: 'nước mắm', amount: '2 tablespoons' },
    ],
    steps: '1. Đập trứng.\n2. Xào cà chua.\n3. Cho trứng vào đảo đều.',
    ...overrides,
  }
}

async function createViaApi(overrides: Record<string, unknown> = {}): Promise<RecipeBody> {
  const res = await request(app).post('/api/recipes').send(validRecipe(overrides))
  expect(res.status).toBe(201)
  return res.body as RecipeBody
}

async function findStarter() {
  const starter = await prisma.recipe.findFirst({
    where: { isStarter: true },
    include: { ingredients: { orderBy: { id: 'asc' } } },
    orderBy: { id: 'asc' },
  })
  if (starter === null) throw new Error('Expected starter recipes in test.db')
  return starter
}

// Keep the 3 starter recipes; remove only what these tests create.
async function cleanUp(): Promise<void> {
  await prisma.recipeIngredient.deleteMany({ where: { recipe: { isStarter: false } } })
  await prisma.recipe.deleteMany({ where: { isStarter: false } })
}

describe('US-01 – /api/recipes', () => {
  beforeEach(cleanUp)
  afterAll(cleanUp)

  it('AC1 + AC6: POST saves the recipe with its ingredients, amounts kept exactly as entered', async () => {
    const res = await request(app).post('/api/recipes').send(validRecipe())

    expect(res.status).toBe(201)
    const created = res.body as RecipeBody
    expect(created).toMatchObject({
      name: 'Trứng xào cà chua',
      cookTimeMinutes: 15,
      servings: 2,
      isStarter: false,
    })
    expect(created.ingredients.map(({ name, amount }) => ({ name, amount }))).toEqual([
      { name: 'trứng', amount: '3 quả' },
      { name: 'cà chua', amount: '2 quả' },
      { name: 'nước mắm', amount: '2 tablespoons' },
    ])

    // Read back through the API ...
    const fetched = await request(app).get(`/api/recipes/${created.id}`)
    expect(fetched.status).toBe(200)
    expect(fetched.body).toEqual(created)

    // ... and straight from the database.
    const inDb = await prisma.recipe.findUnique({
      where: { id: created.id },
      include: { ingredients: { orderBy: { id: 'asc' } } },
    })
    expect(inDb?.name).toBe('Trứng xào cà chua')
    expect(inDb?.ingredients.map((i) => i.amount)).toEqual(['3 quả', '2 quả', '2 tablespoons'])
  })

  it('ignores isStarter from the client: a created recipe is never a starter', async () => {
    const created = await createViaApi({ isStarter: true })

    expect(created.isStarter).toBe(false)
    const inDb = await prisma.recipe.findUnique({ where: { id: created.id } })
    expect(inDb?.isStarter).toBe(false)
  })

  it.each(['', '   '])('AC5: POST with name %j returns 400 "Name is required" and saves nothing', async (name) => {
    const before = await prisma.recipe.count()

    const res = await request(app).post('/api/recipes').send(validRecipe({ name }))

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ error: 'Name is required' })
    expect(await prisma.recipe.count()).toBe(before)
  })

  it('AC5: PUT with an empty name returns 400 "Name is required" and leaves the recipe unchanged', async () => {
    const created = await createViaApi()

    const res = await request(app).put(`/api/recipes/${created.id}`).send(validRecipe({ name: '' }))

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ error: 'Name is required' })
    const inDb = await prisma.recipe.findUnique({ where: { id: created.id } })
    expect(inDb?.name).toBe('Trứng xào cà chua')
  })

  it('AC3: PUT changes the name and replaces the ingredients', async () => {
    const created = await createViaApi()

    const res = await request(app)
      .put(`/api/recipes/${created.id}`)
      .send(validRecipe({ name: 'Trứng xào cà chua hành lá', ingredients: [{ name: 'hành lá', amount: '2 cọng' }] }))

    expect(res.status).toBe(200)
    expect((res.body as RecipeBody).name).toBe('Trứng xào cà chua hành lá')

    const fetched = await request(app).get(`/api/recipes/${created.id}`)
    expect((fetched.body as RecipeBody).name).toBe('Trứng xào cà chua hành lá')

    const ingredientsInDb = await prisma.recipeIngredient.findMany({ where: { recipeId: created.id } })
    expect(ingredientsInDb.map(({ name, amount }) => ({ name, amount }))).toEqual([
      { name: 'hành lá', amount: '2 cọng' },
    ])
  })

  it('AC4: DELETE removes the recipe and its ingredients; GET /:id then returns 404', async () => {
    const created = await createViaApi()

    const res = await request(app).delete(`/api/recipes/${created.id}`)

    expect(res.status).toBe(204)
    const fetched = await request(app).get(`/api/recipes/${created.id}`)
    expect(fetched.status).toBe(404)
    expect(fetched.body).toEqual({ error: 'Recipe not found' })
    expect(await prisma.recipe.findUnique({ where: { id: created.id } })).toBeNull()
    expect(await prisma.recipeIngredient.count({ where: { recipeId: created.id } })).toBe(0)
  })

  it.each([String(UNKNOWN_ID), 'abc'])('GET, PUT and DELETE on unknown id %j return 404', async (id) => {
    const before = await prisma.recipe.count()

    const get = await request(app).get(`/api/recipes/${id}`)
    const put = await request(app).put(`/api/recipes/${id}`).send(validRecipe())
    const del = await request(app).delete(`/api/recipes/${id}`)

    for (const res of [get, put, del]) {
      expect(res.status).toBe(404)
      expect(res.body).toEqual({ error: 'Recipe not found' })
    }
    expect(await prisma.recipe.count()).toBe(before)
  })
})

describe('US-05 AC3 – starter recipes are read-only', () => {
  beforeEach(cleanUp)
  afterAll(cleanUp)

  it('PUT on a starter recipe returns 403 and the recipe is unchanged', async () => {
    const starter = await findStarter()

    const res = await request(app)
      .put(`/api/recipes/${starter.id}`)
      .send(validRecipe({ name: 'Changed', ingredients: [{ name: 'muối', amount: '1' }] }))

    expect(res.status).toBe(403)
    expect(res.body).toEqual({ error: 'Starter recipes cannot be changed' })
    expect(await findStarter()).toEqual(starter)
  })

  it('DELETE on a starter recipe returns 403 and the recipe still exists', async () => {
    const starter = await findStarter()

    const res = await request(app).delete(`/api/recipes/${starter.id}`)

    expect(res.status).toBe(403)
    expect(res.body).toEqual({ error: 'Starter recipes cannot be changed' })
    expect(await findStarter()).toEqual(starter)
    expect(await prisma.recipe.count({ where: { isStarter: true } })).toBe(3)
  })
})
