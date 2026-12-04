import type { Suggestion } from '../types/suggestion'

export async function fetchSuggestions(): Promise<Suggestion[]> {
  const response = await fetch('/api/suggestions')
  if (!response.ok) throw new Error(`Could not load suggestions (${response.status})`)
  return response.json() as Promise<Suggestion[]>
}
