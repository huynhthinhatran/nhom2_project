import { Router, type Request, type Response } from 'express'
import {
  createRecipe,
  deleteRecipe,
  getRecipe,
  isStarterRecipe,
  listRecipes,
  updateRecipe,
} from '../services/recipe-service.js'
import { markCooked } from '../services/cooked-service.js'
import { MAX_INT, recipeSchema, type RecipeInput } from './recipe-schema.js'

export const recipesRouter = Router()

function parseId(value: string): number | null {
  if (!/^\d+$/.test(value)) return null
  const id = Number(value)
  return id <= MAX_INT ? id : null
}

function parseBody(req: Request, res: Response): RecipeInput | null {
  const result = recipeSchema.safeParse(req.body)
  if (result.success) return result.data
  res.status(400).json({ error: result.error.issues[0]?.message ?? 'Invalid request body' })
  return null
}

function sendNotFound(res: Response): void {
  res.status(404).json({ error: 'Recipe not found' })
}

// Checked before the body and before any write, so a starter recipe is never changed.
async function rejectIfStarter(id: number | null, res: Response): Promise<boolean> {
  if (id === null || !(await isStarterRecipe(id))) return false
  res.status(403).json({ error: 'Starter recipes cannot be changed' })
  return true
}

recipesRouter.get('/', async (_req, res) => {
  res.json(await listRecipes())
})

recipesRouter.get('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  const recipe = id === null ? null : await getRecipe(id)
  if (recipe === null) {
    sendNotFound(res)
    return
  }
  res.json(recipe)
})

recipesRouter.post('/', async (req, res) => {
  const input = parseBody(req, res)
  if (input === null) return
  res.status(201).json(await createRecipe(input))
})

recipesRouter.put('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  if (await rejectIfStarter(id, res)) return
  const input = parseBody(req, res)
  if (input === null) return
  const recipe = id === null ? null : await updateRecipe(id, input)
  if (recipe === null) {
    sendNotFound(res)
    return
  }
  res.json(recipe)
})

// US-06: allowed for starter recipes too – cooking a recipe does not change it.
recipesRouter.post('/:id/cooked', async (req, res) => {
  // No body is needed, but a JSON body is required: an HTML form on another site can only send
  // form or text bodies without a CORS preflight, so this blocks cross-site requests (CSRF).
  if (!req.is('application/json')) {
    res.status(415).json({ error: 'Content-Type must be application/json' })
    return
  }
  const id = parseId(req.params.id)
  const outcome = id === null ? null : await markCooked(id)
  if (outcome === null || outcome.kind === 'not-found') {
    sendNotFound(res)
    return
  }
  if (outcome.kind === 'incomplete') {
    res.status(400).json({ error: `Cannot mark as cooked: missing ${outcome.missing.join(', ')}` })
    return
  }
  res.json({ removed: outcome.removed })
})

recipesRouter.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  if (await rejectIfStarter(id, res)) return
  if (id === null || !(await deleteRecipe(id))) {
    sendNotFound(res)
    return
  }
  res.status(204).end()
})
