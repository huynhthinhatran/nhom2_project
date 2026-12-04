import type { PantryItem, Prisma } from '@prisma/client'
import { prisma } from '../prisma-client.js'

// US-03 matching rules (docs/PRD.md). Do not change them without changing the PRD.

// Basics are always available and never count as missing.
export const BASICS: readonly string[] = ['muối', 'đường', 'dầu ăn', 'nước mắm', 'tiêu', 'gạo']

// Names in the same group are the same ingredient. The first name is the canonical key.
export const SYNONYM_GROUPS: readonly (readonly string[])[] = [['trứng', 'trứng gà']]

const TIME_ZONE = 'Asia/Ho_Chi_Minh'

// Ignore case and extra spaces, normalize Unicode, keep accents.
export function normalizeName(name: string): string {
  return name.normalize('NFC').toLowerCase().trim().replace(/\s+/g, ' ').normalize('NFC')
}

const canonicalBySynonym = new Map<string, string>()
for (const group of SYNONYM_GROUPS) {
  const [canonical] = group.map(normalizeName)
  if (canonical === undefined) continue
  for (const name of group) canonicalBySynonym.set(normalizeName(name), canonical)
}

// Two names match only if their keys are equal. No partial match.
export function ingredientKey(name: string): string {
  const normalized = normalizeName(name)
  return canonicalBySynonym.get(normalized) ?? normalized
}

const basicKeys = new Set(BASICS.map(ingredientKey))

// Today's date in Vietnam as YYYY-MM-DD ("en-CA" formats dates as YYYY-MM-DD).
export function todayInVietnam(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

const recipeWithIngredients = {
  ingredients: { orderBy: { id: 'asc' } },
} satisfies Prisma.RecipeInclude

type RecipeWithIngredients = Prisma.RecipeGetPayload<{ include: typeof recipeWithIngredients }>

export type MissingReason = 'missing' | 'expired'

export interface Suggestion {
  recipe: Pick<
    RecipeWithIngredients,
    'id' | 'name' | 'cookTimeMinutes' | 'servings' | 'steps' | 'isStarter' | 'ingredients'
  >
  missing: { name: string; reason: MissingReason }[]
  matchedIngredients: { name: string; expiresOn: string }[]
}

interface PantryEntry {
  usable: { name: string; expiresOn: string } | null // the earliest unexpired item (rule 2)
}

type PantryItemFields = Pick<PantryItem, 'name' | 'expiresOn'>

// One entry per ingredient key. Usable up to and including the expiry date (rule 1).
// YYYY-MM-DD strings compare in date order.
function indexPantry(items: PantryItemFields[], today: string): Map<string, PantryEntry> {
  const pantry = new Map<string, PantryEntry>()
  for (const item of items) {
    const key = ingredientKey(item.name)
    const entry = pantry.get(key) ?? { usable: null }
    if (item.expiresOn >= today && (entry.usable === null || item.expiresOn < entry.usable.expiresOn)) {
      entry.usable = { name: item.name, expiresOn: item.expiresOn }
    }
    pantry.set(key, entry)
  }
  return pantry
}

function suggestRecipe(recipe: RecipeWithIngredients, pantry: Map<string, PantryEntry>): Suggestion | null {
  const missing: Suggestion['missing'] = []
  const matchedIngredients: Suggestion['matchedIngredients'] = []
  const seen = new Set<string>()
  let usesNonBasic = false

  for (const ingredient of recipe.ingredients) {
    const key = ingredientKey(ingredient.name)
    if (seen.has(key)) continue
    seen.add(key)

    const entry = pantry.get(key)
    const isBasic = basicKeys.has(key)
    if (entry?.usable) {
      matchedIngredients.push(entry.usable)
      if (!isBasic) usesNonBasic = true
    } else if (!isBasic) {
      // Rule 3. "expired" when I listed it but every copy has expired.
      missing.push({ name: ingredient.name, reason: entry ? 'expired' : 'missing' })
    }
  }

  // Rule 4: uses at least one usable non-basic ingredient and is missing 0 or 1.
  if (!usesNonBasic || missing.length > 1) return null

  const { id, name, cookTimeMinutes, servings, steps, isStarter, ingredients } = recipe
  return {
    recipe: { id, name, cookTimeMinutes, servings, steps, isStarter, ingredients },
    missing,
    matchedIngredients,
  }
}

// Pure: no database and no clock, so it is easy to test. Keeps the order of `recipes` (US-04 sorts later).
export function buildSuggestions(
  recipes: RecipeWithIngredients[],
  pantryItems: PantryItemFields[],
  today: string,
): Suggestion[] {
  const pantry = indexPantry(pantryItems, today)
  return recipes.flatMap((recipe) => suggestRecipe(recipe, pantry) ?? [])
}

export async function listSuggestions(): Promise<Suggestion[]> {
  const [recipes, pantryItems] = await Promise.all([
    prisma.recipe.findMany({ include: recipeWithIngredients, orderBy: { id: 'asc' } }),
    prisma.pantryItem.findMany({ select: { name: true, expiresOn: true } }),
  ])
  return buildSuggestions(recipes, pantryItems, todayInVietnam())
}
