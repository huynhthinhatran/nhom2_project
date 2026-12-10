import { useCallback, useEffect, useState } from 'react'
import { markRecipeCooked } from '../api/recipes'
import { fetchSuggestions } from '../api/suggestions'
import { CheckIcon, ClockIcon, PotIcon } from '../components/icons'
import type { Suggestion } from '../types/suggestion'
import { formatDate } from '../utils/format-date'

function missingNote(missing: NonNullable<Suggestion['missing']>): string {
  return missing.reason === 'expired'
    ? `Missing: ${missing.name} (expired)`
    : `Missing: ${missing.name}`
}

// Dates are YYYY-MM-DD, so plain string order is date order.
function soonestExpiry(uses: Suggestion['uses']): string | null {
  return uses.reduce<string | null>(
    (soonest, use) => (soonest === null || use.expiresOn < soonest ? use.expiresOn : soonest),
    null,
  )
}

interface CardProps {
  suggestion: Suggestion
  busy: boolean
  // Only "Ready to cook" cards get the button (US-06 AC6).
  onCooked?: (s: Suggestion) => void
}

function SuggestionCard({ suggestion: s, busy, onCooked }: CardProps) {
  const soonest = soonestExpiry(s.uses)
  return (
    <li className="suggestion-card">
      {(soonest !== null || s.isStarter) && (
        <div className="suggestion-card-badges">
          {soonest !== null && (
            // Visual summary only: the same date is read out in the uses list below.
            <span className="expiry-badge" aria-hidden="true">
              <ClockIcon /> Expires {formatDate(soonest)}
            </span>
          )}
          {s.isStarter && <span className="starter-badge">Starter</span>}
        </div>
      )}
      <strong>{s.name}</strong>
      {s.uses.length > 0 && (
        <ul className="suggestion-uses">
          {s.uses.map((u) => (
            <li key={u.name}>
              {u.name}: expires {formatDate(u.expiresOn)}
            </li>
          ))}
        </ul>
      )}
      {s.missing === null ? (
        <div className="status status--ok">
          <CheckIcon />
          <span>You have everything</span>
        </div>
      ) : (
        <div
          className={`status ${s.missing.reason === 'expired' ? 'status--expired' : 'status--missing'}`}
        >
          <span className="status-dot" aria-hidden="true" />
          <span className="missing">{missingNote(s.missing)}</span>
        </div>
      )}
      {onCooked !== undefined && (
        <button
          type="button"
          className="cooked-button"
          aria-label={`I cooked ${s.name}`}
          disabled={busy}
          onClick={() => onCooked(s)}
        >
          I cooked this
        </button>
      )}
    </li>
  )
}

interface GroupProps {
  id: string
  title: string
  subtitle: string
  suggestions: Suggestion[]
  busyId: number | null
  onCooked?: (s: Suggestion) => void
}

function SuggestionGroup({ id, title, subtitle, suggestions, busyId, onCooked }: GroupProps) {
  if (suggestions.length === 0) return null
  return (
    <section className="suggestion-group" aria-labelledby={id}>
      <div className="suggestion-group-header">
        <div>
          <h3 id={id}>{title}</h3>
          <p>{subtitle}</p>
        </div>
        <span className="suggestion-count">{suggestions.length}</span>
      </div>
      <ul className="suggestion-list">
        {suggestions.map((s) => (
          <SuggestionCard
            key={s.recipeId}
            suggestion={s}
            // While one request runs, every button is disabled (the list reloads right after).
            busy={busyId !== null}
            onCooked={onCooked}
          />
        ))}
      </ul>
    </section>
  )
}

export function SuggestionsPage() {
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)

  const load = useCallback(async (isActive: () => boolean = () => true) => {
    try {
      const loaded = await fetchSuggestions()
      if (isActive()) setSuggestions(loaded)
    } catch (cause: unknown) {
      if (isActive()) setError(cause instanceof Error ? cause.message : 'Something went wrong')
    }
  }, [])

  useEffect(() => {
    let active = true
    void load(() => active)
    return () => {
      active = false
    }
  }, [load])

  // US-06: remove the used ingredients, say which, then reload (the list may change).
  async function handleCooked(s: Suggestion) {
    setBusyId(s.recipeId)
    setError('')
    setNotice('')
    try {
      const { removed } = await markRecipeCooked(s.recipeId)
      setNotice(
        removed.length === 0
          ? 'Nothing was removed from My Ingredients'
          : `Removed: ${removed.map((item) => item.name).join(', ')}`,
      )
      await load()
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section>
      <h2>Suggestions</h2>
      {error !== '' && <p className="error" role="alert">{error}</p>}
      {notice !== '' && <p className="notice" role="status">{notice}</p>}
      {suggestions === null ? (
        error === '' && <p>Loading…</p>
      ) : suggestions.length === 0 ? (
        <div className="empty-state">
          <PotIcon />
          <p>
            <strong>No recipe matches your ingredients yet</strong>
          </p>
          <p>Add a few ingredients in My Ingredients and check again.</p>
        </div>
      ) : (
        <>
          {/* The API already puts complete recipes first (US-04), so the two groups keep its order.
              Group and status line both use `missing === null`, so a card can never disagree with its group. */}
          <SuggestionGroup
            id="ready-heading"
            title="Ready to cook"
            subtitle="Every ingredient is at home"
            suggestions={suggestions.filter((s) => s.missing === null)}
            busyId={busyId}
            onCooked={(s) => void handleCooked(s)}
          />
          <SuggestionGroup
            id="almost-heading"
            title="Almost there"
            subtitle="Just one ingredient missing"
            suggestions={suggestions.filter((s) => s.missing !== null)}
            busyId={busyId}
          />
          <p className="suggestion-note">
            Within each group, recipes whose ingredients expire soonest come first.
          </p>
        </>
      )}
    </section>
  )
}
