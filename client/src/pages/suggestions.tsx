import { useEffect, useState } from 'react'
import { fetchSuggestions } from '../api/suggestions'
import type { Suggestion } from '../types/suggestion'
import { formatDate } from '../utils/format-date'

function missingNote(missing: NonNullable<Suggestion['missing']>): string {
  return missing.reason === 'expired'
    ? `Missing: ${missing.name} (expired)`
    : `Missing: ${missing.name}`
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
        if (active) setError(cause instanceof Error ? cause.message : 'Something went wrong')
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
        <ul className="suggestion-list">
          {suggestions.map((s) => (
            <li key={s.recipeId}>
              <strong>{s.name}</strong>
              {s.missing === null ? (
                <span> – You have everything</span>
              ) : (
                <span className="missing"> – {missingNote(s.missing)}</span>
              )}
              <ul>
                {s.uses.map((u) => (
                  <li key={u.name}>
                    {u.name}: expires {formatDate(u.expiresOn)}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
