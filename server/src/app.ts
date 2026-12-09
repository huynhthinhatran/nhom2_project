import express from 'express'
import { errorHandler } from './middleware/error-handler.js'
import { hostCheck } from './middleware/host-check.js'
import { pantryItemsRouter } from './routes/pantry-items.js'
import { recipesRouter } from './routes/recipes.js'
import { suggestionsRouter } from './routes/suggestions.js'

export const app = express()

app.use(hostCheck())
app.use(express.json())
app.use('/api/recipes', recipesRouter)
app.use('/api/pantry-items', pantryItemsRouter)
app.use('/api/suggestions', suggestionsRouter)
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' })
})
app.use(errorHandler)
