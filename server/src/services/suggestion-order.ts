// US-04 order of suggestions (PRD section 3). Pure functions: no database, no clock.
import type { Suggestion } from './suggestion-rules.js'

// Vietnamese alphabetical order, upper/lower case ignored ("Ăn…" < "Bánh…" < "bò…" < "Canh…").
const nameOrder = new Intl.Collator('vi')

// Expiry dates of the ingredients the recipe uses, soonest first. YYYY-MM-DD sorts as text.
function datesSoonestFirst(suggestion: Suggestion): string[] {
  return suggestion.uses.map((use) => use.expiresOn).sort()
}

export function compareSuggestions(a: Suggestion, b: Suggestion): number {
  // (1) Complete recipes before recipes missing one.
  if (a.complete !== b.complete) return a.complete ? -1 : 1

  // (2) Earliest date first, then the next date, and so on.
  const datesA = datesSoonestFirst(a)
  const datesB = datesSoonestFirst(b)
  const shared = Math.min(datesA.length, datesB.length)
  for (let i = 0; i < shared; i++) {
    if (datesA[i] !== datesB[i]) return datesA[i] < datesB[i] ? -1 : 1
  }
  // All shared dates are equal: the recipe with more dates comes first.
  if (datesA.length !== datesB.length) return datesB.length - datesA.length

  // (3) Recipe name. Same name: id order, so the result never depends on the database.
  return nameOrder.compare(a.name, b.name) || a.recipeId - b.recipeId
}

// Returns a new array in US-04 order; the input is not changed.
export function orderSuggestions(suggestions: Suggestion[]): Suggestion[] {
  return [...suggestions].sort(compareSuggestions)
}
