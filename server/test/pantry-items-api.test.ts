import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/prisma-client.js'

// US-02 – Manage my ingredients: /api/pantry-items

interface PantryItemBody {
  id: number
  name: string
  expiresOn: string
}

const INVALID_DATE = 'Expiry date must be a valid date (YYYY-MM-DD)'

async function createViaApi(name: string, expiresOn: string): Promise<PantryItemBody> {
  const res = await request(app).post('/api/pantry-items').send({ name, expiresOn })
  expect(res.status).toBe(201)
  return res.body as PantryItemBody
}

async function cleanUp(): Promise<void> {
  await prisma.pantryItem.deleteMany()
}

beforeEach(cleanUp)
afterAll(cleanUp)

describe('US-02 – /api/pantry-items', () => {
  it('AC1: POST saves the ingredient (name trimmed) and GET lists it', async () => {
    const res = await request(app).post('/api/pantry-items').send({ name: '  trứng  ', expiresOn: '2026-12-03' })

    expect(res.status).toBe(201)
    const created = res.body as PantryItemBody
    expect(created).toMatchObject({ name: 'trứng', expiresOn: '2026-12-03' })

    const inDb = await prisma.pantryItem.findUnique({ where: { id: created.id } })
    expect(inDb).toMatchObject({ name: 'trứng', expiresOn: '2026-12-03' })

    const list = await request(app).get('/api/pantry-items')
    expect(list.status).toBe(200)
    expect(list.body).toEqual([created])
  })

  it.each([
    ['missing', { name: 'trứng' }],
    ['empty', { name: 'trứng', expiresOn: '' }],
  ])('AC2: POST with %s expiry date returns 400 "Expiry date is required" and saves nothing', async (_label, body) => {
    const res = await request(app).post('/api/pantry-items').send(body)

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ error: 'Expiry date is required' })
    expect(await prisma.pantryItem.count()).toBe(0)
  })

  it.each(['', '   '])('POST with name %j returns 400 "Name is required" and saves nothing', async (name) => {
    const res = await request(app).post('/api/pantry-items').send({ name, expiresOn: '2026-12-03' })

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ error: 'Name is required' })
    expect(await prisma.pantryItem.count()).toBe(0)
  })

  it.each(['2026-02-30', '03/12/2026', '2026-12-3'])(
    'POST with invalid date %j returns 400 and saves nothing',
    async (expiresOn) => {
      const res = await request(app).post('/api/pantry-items').send({ name: 'trứng', expiresOn })

      expect(res.status).toBe(400)
      expect(res.body).toEqual({ error: INVALID_DATE })
      expect(await prisma.pantryItem.count()).toBe(0)
    },
  )

  it('AC4: PUT changes the expiry date and it is saved', async () => {
    const created = await createViaApi('trứng', '2026-12-03')

    const res = await request(app)
      .put(`/api/pantry-items/${created.id}`)
      .send({ name: 'trứng', expiresOn: '2026-12-05' })

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ id: created.id, name: 'trứng', expiresOn: '2026-12-05' })
    const inDb = await prisma.pantryItem.findUnique({ where: { id: created.id } })
    expect(inDb?.expiresOn).toBe('2026-12-05')
  })

  it('PUT with an invalid body returns 400 and leaves the item unchanged', async () => {
    const created = await createViaApi('trứng', '2026-12-03')

    const res = await request(app).put(`/api/pantry-items/${created.id}`).send({ name: 'trứng', expiresOn: '' })

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ error: 'Expiry date is required' })
    const inDb = await prisma.pantryItem.findUnique({ where: { id: created.id } })
    expect(inDb).toMatchObject({ name: 'trứng', expiresOn: '2026-12-03' })
  })

  it('AC3: DELETE removes the item from the database; a second DELETE returns 404', async () => {
    const created = await createViaApi('trứng', '2026-12-03')
    const other = await createViaApi('cà chua', '2026-12-04')

    const res = await request(app).delete(`/api/pantry-items/${created.id}`)

    expect(res.status).toBe(204)
    expect(await prisma.pantryItem.findUnique({ where: { id: created.id } })).toBeNull()
    // Only the deleted item is gone.
    expect(await prisma.pantryItem.findUnique({ where: { id: other.id } })).not.toBeNull()

    const again = await request(app).delete(`/api/pantry-items/${created.id}`)
    expect(again.status).toBe(404)
    expect(again.body).toEqual({ error: 'Ingredient not found' })
  })

  it.each(['999999', '0', 'abc'])('PUT and DELETE on unknown id %j return 404', async (id) => {
    await createViaApi('trứng', '2026-12-03')

    const put = await request(app).put(`/api/pantry-items/${id}`).send({ name: 'trứng', expiresOn: '2026-12-05' })
    const del = await request(app).delete(`/api/pantry-items/${id}`)

    for (const res of [put, del]) {
      expect(res.status).toBe(404)
      expect(res.body).toEqual({ error: 'Ingredient not found' })
    }
    expect(await prisma.pantryItem.count()).toBe(1)
  })

  it('GET lists the soonest expiry first; past dates and duplicate names are allowed (needed by US-03)', async () => {
    const later = await createViaApi('trứng', '2026-12-10')
    const expired = await createViaApi('trứng', '2020-01-01')
    const sooner = await createViaApi('cà chua', '2026-12-02')

    const res = await request(app).get('/api/pantry-items')

    expect(res.status).toBe(200)
    expect((res.body as PantryItemBody[]).map((item) => item.id)).toEqual([expired.id, sooner.id, later.id])
  })
})
