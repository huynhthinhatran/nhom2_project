import { Router } from 'express'
import { listSuggestions } from '../services/suggestion-service.js'

export const suggestionsRouter = Router()

suggestionsRouter.get('/', async (_req, res) => {
  res.json(await listSuggestions())
})
