import type { Suggestion } from '../types/suggestion'

const BASE = '/api/suggestions'

async function readError(response: Response): Promise<string> {
  const data: unknown = await response.json().catch(() => null)
  if (typeof data === 'object' && data !== null && 'error' in data && typeof data.error === 'string') {
    return data.error
  }
  return `Request failed (${response.status})`
}

export async function fetchSuggestions(): Promise<Suggestion[]> {
  const response = await fetch(BASE, { method: 'GET' })
  if (!response.ok) throw new Error(await readError(response))
  return response.json() as Promise<Suggestion[]>
}
