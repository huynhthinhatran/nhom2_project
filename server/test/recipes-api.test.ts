import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { app } from '../src/app.js'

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
