// US-03 matching and suggestion rules (PRD section 3). Pure functions: no database, no clock.
// Ordering of suggestions (US-04) is not done here.

// Always available, never missing (PRD US-03, name matching rule 3).
export const BASICS = ['muối', 'đường', 'dầu ăn', 'nước mắm', 'tiêu', 'gạo']

// Names in one group are the same ingredient (PRD US-03, name matching rule 2).
export const SYNONYM_GROUPS: string[][] = [['trứng', 'trứng gà']]

// Same Unicode form, lower case, no extra spaces. Accents are kept ("trung" stays "trung").
export function normalizeName(name: string): string {
  return name.normalize('NFC').toLocaleLowerCase('vi').trim().replace(/\s+/g, ' ')
}

const synonymKey = new Map<string, string>()
for (const group of SYNONYM_GROUPS) {
  const key = normalizeName(group[0] ?? '')
  for (const name of group) synonymKey.set(normalizeName(name), key)
}

// Two names match when their keys are equal. No partial matching.
export function matchKey(name: string): string {
  const normalized = normalizeName(name)
  return synonymKey.get(normalized) ?? normalized
}

const basicKeys = new Set(BASICS.map(matchKey))

// "Today" as YYYY-MM-DD in Vietnam, whatever the server's own time zone is.
export function todayInVietnam(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export interface PantryInput {
  name: string
  expiresOn: string // YYYY-MM-DD
}

export interface RecipeForSuggestion {
  id: number
  name: string
  isStarter: boolean
  ingredients: { name: string }[]
}

export type MissingReason = 'not-available' | 'expired'

export interface Suggestion {
  recipeId: number
  name: string
  isStarter: boolean
  complete: boolean
  missing: { name: string; reason: MissingReason } | null
  uses: { name: string; expiresOn: string }[]
}

interface PantryState {
  earliestUsable: string | null
  hasExpired: boolean
}

function buildPantry(items: PantryInput[], today: string): Map<string, PantryState> {
  const pantry = new Map<string, PantryState>()
  for (const item of items) {
    const key = matchKey(item.name)
    const state = pantry.get(key) ?? { earliestUsable: null, hasExpired: false }
    // Rule 1: usable up to and including the expiry date. YYYY-MM-DD compares as text.
    if (item.expiresOn >= today) {
      // Rule 2: the earliest unexpired date counts.
      if (state.earliestUsable === null || item.expiresOn < state.earliestUsable) {
        state.earliestUsable = item.expiresOn
      }
    } else {
      state.hasExpired = true
    }
    pantry.set(key, state)
  }
  return pantry
}

export function buildSuggestions(
  recipes: RecipeForSuggestion[],
  pantryItems: PantryInput[],
  today: string,
): Suggestion[] {
  const pantry = buildPantry(pantryItems, today)
  const suggestions: Suggestion[] = []

  for (const recipe of recipes) {
    const seen = new Set<string>()
    const uses: Suggestion['uses'] = []
    const missing: { name: string; reason: MissingReason }[] = []

    for (const ingredient of recipe.ingredients) {
      const key = matchKey(ingredient.name)
      if (seen.has(key)) continue
      seen.add(key)
      if (basicKeys.has(key)) continue

      const state = pantry.get(key)
      if (state?.earliestUsable) {
        uses.push({ name: ingredient.name, expiresOn: state.earliestUsable })
      } else {
        // Rule 3: not a basic and no usable match.
        missing.push({ name: ingredient.name, reason: state?.hasExpired ? 'expired' : 'not-available' })
      }
    }

    // Rule 4: uses at least one of my non-basic ingredients and misses 0 or 1.
    if (uses.length === 0 || missing.length > 1) continue
    suggestions.push({
      recipeId: recipe.id,
      name: recipe.name,
      isStarter: recipe.isStarter,
      complete: missing.length === 0,
      missing: missing[0] ?? null,
      uses,
    })
  }
  return suggestions
}
