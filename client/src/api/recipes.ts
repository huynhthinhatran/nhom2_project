import type { Recipe, RecipeInput } from '../types/recipe'

const BASE = '/api/recipes'

async function send(url: string, method = 'GET', body?: RecipeInput): Promise<Response> {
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

export async function deleteRecipe(id: number): Promise<void> {
  await send(`${BASE}/${id}`, 'DELETE')
}
