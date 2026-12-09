import type { PantryItem } from '../types/pantry-item'
import type { Recipe, RecipeInput } from '../types/recipe'

export interface CookedResult {
  removed: Pick<PantryItem, 'id' | 'name' | 'expiresOn'>[]
}

const BASE = '/api/recipes'

async function send(url: string, method = 'GET', body?: RecipeInput | Record<string, never>): Promise<Response> {
  const response = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!response.ok) throw new Error(await readError(response))
  return response
}

async function readError(response: Response): Promise<string> {
  const data: unknown = await response.json().catch(() => null)
  if (typeof data === 'object' && data !== null && 'error' in data && typeof data.error === 'string') {
    return data.error
  }
  return `Request failed (${response.status})`
}

export async function fetchRecipes(): Promise<Recipe[]> {
  return (await send(BASE)).json() as Promise<Recipe[]>
}

export async function createRecipe(input: RecipeInput): Promise<void> {
  await send(BASE, 'POST', input)
}

export async function updateRecipe(id: number, input: RecipeInput): Promise<void> {
  await send(`${BASE}/${id}`, 'PUT', input)
}

// US-06: removes the pantry items this recipe used; returns them.
export async function markRecipeCooked(id: number): Promise<CookedResult> {
  // Empty JSON body on purpose: the server rejects non-JSON requests (CSRF protection).
  return (await send(`${BASE}/${id}/cooked`, 'POST', {})).json() as Promise<CookedResult>
}

export async function deleteRecipe(id: number): Promise<void> {
  await send(`${BASE}/${id}`, 'DELETE')
}
