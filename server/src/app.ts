import express from 'express'
import { errorHandler } from './middleware/error-handler.js'
import { hostCheck } from './middleware/host-check.js'
import { healthRouter } from './routes/health.js'
import { pantryItemsRouter } from './routes/pantry-items.js'
import { recipesRouter } from './routes/recipes.js'
import { suggestionsRouter } from './routes/suggestions.js'

export const app = express()

// Hides `X-Powered-By: Express`, which tells an attacker which framework to look up
// (security report, finding 8).
app.disable('x-powered-by')

// Mounted before hostCheck on purpose: a hosting platform's health checker calls the service by its
// internal address or by a platform host name, which is not in ALLOWED_HOSTS, so a check behind
// hostCheck would get 403 and the platform would treat the service as down. The route answers with
// a fixed `{ status: 'ok' }` and reads nothing, so answering it from any host leaks nothing.
app.use('/health', healthRouter)

app.use(hostCheck())
app.use(express.json())
app.use('/api/recipes', recipesRouter)
app.use('/api/pantry-items', pantryItemsRouter)
app.use('/api/suggestions', suggestionsRouter)
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' })
})
app.use(errorHandler)
