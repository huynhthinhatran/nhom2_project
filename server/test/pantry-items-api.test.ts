// API tests for US-02 (manage my ingredients). Source: docs/PRD.md.
import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/prisma-client.js'

interface PantryItemBody {
  id: number
  name: string
  expiresOn: string
}

async function addItem(name: string, expiresOn: string): Promise<PantryItemBody> {
  const res = await request(app).post('/api/pantry-items').send({ name, expiresOn })
  expect(res.status).toBe(201)
  return res.body as PantryItemBody
}

async function removeAllItems(): Promise<void> {
  await prisma.pantryItem.deleteMany()
}

beforeEach(removeAllItems)
afterAll(removeAllItems)

describe('/api/pantry-items – US-02', () => {
  it('AC1: an ingredient I add is saved and shown in the list with its expiry date', async () => {
    const item = await addItem('trứng', '2026-12-03')

    const res = await request(app).get('/api/pantry-items')

    expect(res.status).toBe(200)
    expect(res.body).toEqual([expect.objectContaining({ id: item.id, name: 'trứng', expiresOn: '2026-12-03' })])
  })

  it('AC2: an empty or impossible expiry date returns 400 and nothing is saved', async () => {
    const empty = await request(app).post('/api/pantry-items').send({ name: 'trứng', expiresOn: '' })
    const impossible = await request(app)
      .post('/api/pantry-items')
      .send({ name: 'cà chua', expiresOn: '2026-02-30' })

    expect(empty.status).toBe(400)
    expect(empty.body).toEqual({ error: 'Expiry date is required' })
    expect(impossible.status).toBe(400)
    expect(impossible.body.error).toMatch(/date/i)
    expect(await prisma.pantryItem.count()).toBe(0)
  })

  it('AC3: DELETE removes the ingredient from the DB; deleting it again returns 404', async () => {
    const item = await addItem('cà chua', '2026-12-05')

    const res = await request(app).delete(`/api/pantry-items/${item.id}`)

    expect(res.status).toBe(204)
    expect(await prisma.pantryItem.findUnique({ where: { id: item.id } })).toBeNull()
    expect((await request(app).delete(`/api/pantry-items/${item.id}`)).status).toBe(404)
  })

  it('AC4: changing the date from 03/12/2026 to 05/12/2026 is saved and shown after reload', async () => {
    const item = await addItem('trứng', '2026-12-03')

    const res = await request(app)
      .put(`/api/pantry-items/${item.id}`)
      .send({ name: 'trứng', expiresOn: '2026-12-05' })

    expect(res.status).toBe(200)
    const list = await request(app).get('/api/pantry-items')
    expect(list.body).toEqual([expect.objectContaining({ id: item.id, expiresOn: '2026-12-05' })])
  })

  it('PRD §6: editing an ingredient that does not exist returns 404', async () => {
    const res = await request(app)
      .put('/api/pantry-items/999999')
      .send({ name: 'trứng', expiresOn: '2026-12-05' })

    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Ingredient not found' })
  })
})
