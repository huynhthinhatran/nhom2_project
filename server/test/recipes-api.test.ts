// API tests for US-01 (manage recipes) and US-05 (starter recipes). Source: docs/PRD.md.
import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/prisma-client.js'

interface RecipeBody {
  id: number
  name: string
  ingredients: { name: string; amount: string }[]
}

const validRecipe = {
  name: 'Trứng xào cà chua',
  steps: 'Xào trứng với cà chua.',
  ingredients: [
    { name: 'trứng', amount: '2 quả' },
    { name: 'cà chua', amount: '1 quả' },
  ],
}

async function createOwnRecipe(): Promise<RecipeBody> {
  const res = await request(app).post('/api/recipes').send(validRecipe)
  expect(res.status).toBe(201)
  return res.body as RecipeBody
}

async function findStarter(name: string) {
  const starter = await prisma.recipe.findFirst({
    where: { name, isStarter: true },
    include: { ingredients: true },
  })
  if (starter === null) throw new Error(`starter recipe "${name}" is missing in test.db`)
  return starter
}

// Starter recipes come from a migration and stay; every recipe a test creates is removed.
async function removeOwnRecipes(): Promise<void> {
  await prisma.recipe.deleteMany({ where: { isStarter: false } })
}

beforeEach(removeOwnRecipes)
afterAll(removeOwnRecipes)

describe('GET /api/recipes', () => {
  // Weak-test fix (Lab 04): the old version only checked "3 items, all isStarter", so it also
  // passed for 3 wrong or identical recipes, or recipes with no ingredients (US-03 needs them).
  it('returns the 3 starter recipes, by name, each with ingredients (US-05 AC1)', async () => {
    const res = await request(app).get('/api/recipes')

    expect(res.status).toBe(200)
    const recipes = res.body as { name: string; isStarter: boolean; ingredients: unknown[] }[]
    expect(recipes.map((r) => r.name).sort()).toEqual(
      ['Bò xào hành tây', 'Canh cà chua trứng', 'Trứng chiên hành lá'].sort(),
    )
    for (const recipe of recipes) {
      expect(recipe.isStarter).toBe(true)
      expect(recipe.ingredients.length).toBeGreaterThan(0)
    }
  })
})

describe('POST and PUT /api/recipes – US-01', () => {
  it('AC5: POST with a blank name returns 400 "Name is required" and saves nothing', async () => {
    const res = await request(app)
      .post('/api/recipes')
      .send({ ...validRecipe, name: '   ' })

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ error: 'Name is required' })
    expect(await prisma.recipe.count({ where: { isStarter: false } })).toBe(0)
  })

  it('AC5: PUT with an empty name returns 400 "Name is required" and keeps the recipe unchanged', async () => {
    const recipe = await createOwnRecipe()

    const res = await request(app)
      .put(`/api/recipes/${recipe.id}`)
      .send({ ...validRecipe, name: '' })

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ error: 'Name is required' })
    const saved = await prisma.recipe.findUnique({ where: { id: recipe.id } })
    expect(saved?.name).toBe('Trứng xào cà chua')
  })

  it('AC3: PUT with a new name saves it, and GET returns the new name', async () => {
    const recipe = await createOwnRecipe()

    const res = await request(app)
      .put(`/api/recipes/${recipe.id}`)
      .send({ ...validRecipe, name: 'Trứng xào cà chua hành lá' })

    expect(res.status).toBe(200)
    const reloaded = await request(app).get(`/api/recipes/${recipe.id}`)
    expect(reloaded.status).toBe(200)
    expect(reloaded.body).toMatchObject({ id: recipe.id, name: 'Trứng xào cà chua hành lá' })
  })

  it('AC6: an ingredient amount such as "2 tablespoons" comes back exactly as it was entered', async () => {
    const res = await request(app)
      .post('/api/recipes')
      .send({ ...validRecipe, ingredients: [{ name: 'nước mắm', amount: '2 tablespoons' }] })

    expect(res.status).toBe(201)
    const reloaded = await request(app).get(`/api/recipes/${(res.body as RecipeBody).id}`)
    expect((reloaded.body as RecipeBody).ingredients).toMatchObject([
      { name: 'nước mắm', amount: '2 tablespoons' },
    ])
  })

  it('PRD §4: "isStarter" sent by a client is ignored, so the new recipe stays editable', async () => {
    const res = await request(app)
      .post('/api/recipes')
      .send({ ...validRecipe, isStarter: true })

    expect(res.status).toBe(201)
    const saved = await prisma.recipe.findUnique({ where: { id: (res.body as RecipeBody).id } })
    expect(saved?.isStarter).toBe(false)
  })
})

describe('DELETE /api/recipes/:id – US-01', () => {
  it('AC4: deletes my recipe and its ingredients; GET then returns 404', async () => {
    const recipe = await createOwnRecipe()

    const res = await request(app).delete(`/api/recipes/${recipe.id}`)

    expect(res.status).toBe(204)
    expect((await request(app).get(`/api/recipes/${recipe.id}`)).status).toBe(404)
    expect(await prisma.recipeIngredient.count({ where: { recipeId: recipe.id } })).toBe(0)
  })
})

describe('PUT and DELETE on a starter recipe – US-05', () => {
  it('AC3: PUT returns 403 and the starter recipe is unchanged', async () => {
    const before = await findStarter('Trứng chiên hành lá')

    const res = await request(app)
      .put(`/api/recipes/${before.id}`)
      .send({ ...validRecipe, name: 'Changed by a test' })

    expect(res.status).toBe(403)
    expect(res.body).toEqual({ error: 'Starter recipes cannot be changed' })
    expect(await findStarter('Trứng chiên hành lá')).toEqual(before)
  })

  it('AC3: DELETE returns 403 and the starter recipe is still there', async () => {
    const before = await findStarter('Canh cà chua trứng')

    const res = await request(app).delete(`/api/recipes/${before.id}`)

    expect(res.status).toBe(403)
    expect(await findStarter('Canh cà chua trứng')).toEqual(before)
  })
})

describe('Broken JSON body – PRD section 6 (case 9)', () => {
  it('POST with invalid JSON returns 400 with the generic message and saves nothing', async () => {
    const before = await request(app).get('/api/recipes')

    const res = await request(app)
      .post('/api/recipes')
      .set('Content-Type', 'application/json')
      .send('{"name": "Trứng chiên",')

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ error: 'Invalid request body or URL' })
    const after = await request(app).get('/api/recipes')
    expect(after.body).toEqual(before.body)
  })
})
