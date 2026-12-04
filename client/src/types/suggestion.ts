import type { RecipeIngredient } from './recipe'

export type MissingReason = 'missing' | 'expired'

export interface MissingIngredient {
  name: string
  reason: MissingReason
}

export interface MatchedIngredient {
  name: string
  expiresOn: string // YYYY-MM-DD
}

// One item of GET /api/suggestions.
export interface Suggestion {
  recipe: {
    id: number
    name: string
    cookTimeMinutes: number | null
    servings: number | null
    steps: string
    isStarter: boolean
    ingredients: RecipeIngredient[]
  }
  missing: MissingIngredient[]
  matchedIngredients: MatchedIngredient[]
}
