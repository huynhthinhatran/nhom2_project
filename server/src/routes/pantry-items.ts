import { Router, type Request, type Response } from 'express'
import {
  createPantryItem,
  deletePantryItem,
  listPantryItems,
  updatePantryItem,
} from '../services/pantry-item-service.js'
import { pantryItemSchema, type PantryItemInput } from './pantry-item-schema.js'
import { MAX_INT } from './recipe-schema.js'

export const pantryItemsRouter = Router()

// Ids start at 1, so "0" is rejected here without a database query.
function parseId(value: string): number | null {
  if (!/^\d+$/.test(value)) return null
  const id = Number(value)
  return id >= 1 && id <= MAX_INT ? id : null
}

function parseBody(req: Request, res: Response): PantryItemInput | null {
  const result = pantryItemSchema.safeParse(req.body)
  if (result.success) return result.data
  res.status(400).json({ error: result.error.issues[0]?.message ?? 'Invalid request body' })
  return null
}

function sendNotFound(res: Response): void {
  res.status(404).json({ error: 'Ingredient not found' })
}

pantryItemsRouter.get('/', async (_req, res) => {
  res.json(await listPantryItems())
})

pantryItemsRouter.post('/', async (req, res) => {
  const input = parseBody(req, res)
  if (input === null) return
  res.status(201).json(await createPantryItem(input))
})

pantryItemsRouter.put('/:id', async (req, res) => {
  const input = parseBody(req, res)
  if (input === null) return
  const id = parseId(req.params.id)
  const item = id === null ? null : await updatePantryItem(id, input)
  if (item === null) {
    sendNotFound(res)
    return
  }
  res.json(item)
})

pantryItemsRouter.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  if (id === null || !(await deletePantryItem(id))) {
    sendNotFound(res)
    return
  }
  res.status(204).end()
})
