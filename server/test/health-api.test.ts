import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { app } from '../src/app.js'

// Liveness check for the hosting platform (Session 9).
describe('GET /health', () => {
  it('answers 200 with a fixed body', async () => {
    const res = await request(app).get('/health')

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ status: 'ok' })
  })

  it('answers even when the Host header is not one of ours', async () => {
    // The platform's health checker calls the service by its internal address, so this route sits
    // before hostCheck. A 403 here would make the platform treat a healthy service as down.
    const res = await request(app).get('/health').set('Host', 'some-platform-internal:10000')

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ status: 'ok' })
  })

  it('does not leak the framework in X-Powered-By', async () => {
    // Security report, finding 8.
    const res = await request(app).get('/health')

    expect(res.headers['x-powered-by']).toBeUndefined()
  })

  it('still blocks the API itself from an unknown host', async () => {
    // Mounting /health early must not weaken fix 2 for everything else.
    const res = await request(app).get('/api/recipes').set('Host', 'attacker.example:3000')

    expect(res.status).toBe(403)
    expect(res.body).toEqual({ error: 'Host not allowed' })
  })
})
