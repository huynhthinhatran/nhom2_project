import { Router, type Request, type Response } from 'express'
import {
  createRecipe,
  deleteRecipe,
  getRecipe,
  listRecipes,
  updateRecipe,
} from '../services/recipe-service.js'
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
  const input = parseBody(req, res)
  if (input === null) return
  const id = parseId(req.params.id)
  const recipe = id === null ? null : await updateRecipe(id, input)
  if (recipe === null) {
    sendNotFound(res)
    return
  }
  res.json(recipe)
})

recipesRouter.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  if (id === null || !(await deleteRecipe(id))) {
    sendNotFound(res)
    return
  }
  res.status(204).end()
})
