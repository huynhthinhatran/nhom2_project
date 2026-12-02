import type { PantryItem, PantryItemInput } from '../types/pantry-item'

const BASE = '/api/pantry-items'

async function send(url: string, method = 'GET', body?: PantryItemInput): Promise<Response> {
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

export async function fetchPantryItems(): Promise<PantryItem[]> {
  return (await send(BASE)).json() as Promise<PantryItem[]>
}

export async function createPantryItem(input: PantryItemInput): Promise<void> {
  await send(BASE, 'POST', input)
}

export async function updatePantryItem(id: number, input: PantryItemInput): Promise<void> {
  await send(`${BASE}/${id}`, 'PUT', input)
}

export async function deletePantryItem(id: number): Promise<void> {
  await send(`${BASE}/${id}`, 'DELETE')
}
