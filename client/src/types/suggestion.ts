// Shape of GET /api/suggestions (see docs/notes/us-03.md).
export interface Suggestion {
  recipeId: number
  name: string
  isStarter: boolean
  complete: boolean
  missing: { name: string; reason: 'not-available' | 'expired' } | null
  uses: { name: string; expiresOn: string }[]
}
