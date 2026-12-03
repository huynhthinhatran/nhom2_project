import express from 'express'
import { errorHandler } from './middleware/error-handler.js'
import { pantryItemsRouter } from './routes/pantry-items.js'
import { recipesRouter } from './routes/recipes.js'

export const app = express()

app.use(express.json())
app.use('/api/recipes', recipesRouter)
app.use('/api/pantry-items', pantryItemsRouter)
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' })
})
app.use(errorHandler)
