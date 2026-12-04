import { useEffect, useState } from 'react'
import { fetchSuggestions } from '../api/suggestions'
import type { MissingIngredient, Suggestion } from '../types/suggestion'

function toMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : 'Something went wrong'
}

function describeMissing({ name, reason }: MissingIngredient): string {
  return reason === 'expired' ? `${name} (expired)` : name
}

export function SuggestionsPage() {
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetchSuggestions()
      .then((loaded) => {
        if (active) setSuggestions(loaded)
      })
      .catch((cause: unknown) => {
        if (active) setError(toMessage(cause))
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <section>
      <h2>Suggestions</h2>
      {error !== '' && <p className="error" role="alert">{error}</p>}
      {suggestions === null ? (
        error === '' && <p>Loading…</p>
      ) : suggestions.length === 0 ? (
        <p>No recipe matches your ingredients yet</p>
      ) : (
        <ul className="recipe-list">
          {suggestions.map(({ recipe, missing }) => (
            <li key={recipe.id}>
              <span className="recipe-name">{recipe.name}</span>
              {missing.length === 0 ? (
                <span>Complete</span>
              ) : (
                <span>Missing: {missing.map(describeMissing).join(', ')}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
