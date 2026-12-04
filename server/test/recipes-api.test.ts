import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { app } from '../src/app.js'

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
