import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { app } from '../src/app.js'

// Security fix 2 (Lab 07): DNS rebinding. Before the fix, `Host: attacker.example` got 200.
describe('Host header check', () => {
  it('answers requests for local host names', async () => {
    for (const host of ['localhost:3000', '127.0.0.1:3000', '[::1]:3000', 'localhost:5173']) {
      const res = await request(app).get('/api/recipes').set('Host', host)
      expect(res.status, host).toBe(200)
    }
  })

  it('rejects reads from another host name with 403', async () => {
    const res = await request(app).get('/api/recipes').set('Host', 'attacker.example:3000')

    expect(res.status).toBe(403)
    expect(res.body).toEqual({ error: 'Host not allowed' })
  })

  it('rejects writes from another host name and changes nothing', async () => {
    const before = await request(app).get('/api/pantry-items')

    const res = await request(app)
      .post('/api/pantry-items')
      .set('Host', 'attacker.example')
      .send({ name: 'trứng', expiresOn: '2026-12-31' })

    expect(res.status).toBe(403)
    const after = await request(app).get('/api/pantry-items')
    expect(after.body).toEqual(before.body)
  })

  it('rejects a host name that only starts like a local one', async () => {
    const res = await request(app).get('/api/recipes').set('Host', 'localhost.attacker.example')
    expect(res.status).toBe(403)
  })
})
