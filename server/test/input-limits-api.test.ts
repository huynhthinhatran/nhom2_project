import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { app } from '../src/app.js'

// Security fix 3 (Lab 07): before the fix a recipe with 90 000 characters of steps was saved (201).
const text = (length: number) => 'a'.repeat(length)

const recipe = (overrides: Record<string, unknown> = {}) => ({
  name: 'Trứng xào cà chua',
  ingredients: [{ name: 'trứng', amount: '2 quả' }],
  steps: 'Xào trứng với cà chua.',
  ...overrides,
})

describe('POST /api/recipes size limits', () => {
  it.each([
    ['name', recipe({ name: text(101) }), 'Name must be at most 100 characters'],
    ['steps', recipe({ steps: text(5001) }), 'Steps must be at most 5000 characters'],
    [
      'ingredient name',
      recipe({ ingredients: [{ name: text(101), amount: '' }] }),
      'Ingredient name must be at most 100 characters',
    ],
    [
      'ingredient amount',
      recipe({ ingredients: [{ name: 'trứng', amount: text(51) }] }),
      'Ingredient amount must be at most 50 characters',
    ],
    [
      'number of ingredients',
      recipe({ ingredients: Array.from({ length: 51 }, (_, i) => ({ name: `nl ${i}`, amount: '' })) }),
      'A recipe can have at most 50 ingredients',
    ],
  ])('rejects a too long %s with 400 and saves nothing', async (_label, body, message) => {
    const before = await request(app).get('/api/recipes')

    const res = await request(app).post('/api/recipes').send(body)

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ error: message })
    const after = await request(app).get('/api/recipes')
    expect(after.body).toHaveLength((before.body as unknown[]).length)
  })

  it('accepts values exactly at the limits', async () => {
    const body = recipe({
      name: text(100),
      steps: text(5000),
      ingredients: Array.from({ length: 50 }, (_, i) => ({ name: `nl ${i}`, amount: text(50) })),
    })

    const res = await request(app).post('/api/recipes').send(body)

    expect(res.status).toBe(201)
    await request(app).delete(`/api/recipes/${(res.body as { id: number }).id}`)
  })

  it('counts the name after trimming spaces', async () => {
    const res = await request(app)
      .post('/api/recipes')
      .send(recipe({ name: `  ${text(100)}  ` }))

    expect(res.status).toBe(201)
    await request(app).delete(`/api/recipes/${(res.body as { id: number }).id}`)
  })
})

describe('PUT /api/recipes/:id size limits', () => {
  it('rejects too long steps and keeps the old recipe', async () => {
    const created = await request(app).post('/api/recipes').send(recipe())
    const id = (created.body as { id: number }).id

    const res = await request(app).put(`/api/recipes/${id}`).send(recipe({ steps: text(5001) }))

    expect(res.status).toBe(400)
    const after = await request(app).get(`/api/recipes/${id}`)
    expect((after.body as { steps: string }).steps).toBe('Xào trứng với cà chua.')
    await request(app).delete(`/api/recipes/${id}`)
  })
})

describe('Pantry item size limits', () => {
  it('rejects a name longer than 100 characters on POST and PUT', async () => {
    const post = await request(app)
      .post('/api/pantry-items')
      .send({ name: text(101), expiresOn: '2026-12-31' })
    expect(post.status).toBe(400)
    expect(post.body).toEqual({ error: 'Name must be at most 100 characters' })

    const created = await request(app)
      .post('/api/pantry-items')
      .send({ name: 'trứng', expiresOn: '2026-12-31' })
    const id = (created.body as { id: number }).id
    const put = await request(app)
      .put(`/api/pantry-items/${id}`)
      .send({ name: text(101), expiresOn: '2026-12-31' })
    expect(put.status).toBe(400)
    await request(app).delete(`/api/pantry-items/${id}`)
  })

  it('accepts a 100-character name', async () => {
    const res = await request(app)
      .post('/api/pantry-items')
      .send({ name: text(100), expiresOn: '2026-12-31' })

    expect(res.status).toBe(201)
    await request(app).delete(`/api/pantry-items/${(res.body as { id: number }).id}`)
  })
})
