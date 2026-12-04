import { Router } from 'express'
import { listSuggestions } from '../services/suggestion-service.js'

export const suggestionsRouter = Router()

// No request body or params, so there is nothing to validate.
suggestionsRouter.get('/', async (_req, res) => {
  res.json(await listSuggestions())
})
