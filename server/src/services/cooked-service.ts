// US-06 "I cooked this": remove from the pantry the ingredients a recipe used.
// The items removed follow the same name matching and "usable" rules as the suggestion card
// (US-03, suggestion-rules.ts), computed again from the database when the button is clicked.
import { prisma } from '../prisma-client.js'
import { BASICS, matchKey, todayInVietnam, type PantryInput } from './suggestion-rules.js'

const basicKeys = new Set(BASICS.map(matchKey))

export interface PantryRow extends PantryInput {
  id: number
}

// Pure: for each non-basic recipe ingredient, the earliest usable pantry item with that name,
// and the names of the non-basic ingredients with no usable item (AC6: then nothing is removed).
export function pickItemsToRemove(
  ingredientNames: string[],
  pantryItems: PantryRow[],
  today: string,
): { items: PantryRow[]; missing: string[] } {
  const wanted = new Map<string, string>()
  for (const name of ingredientNames) {
    const key = matchKey(name)
    if (!basicKeys.has(key) && !wanted.has(key)) wanted.set(key, name.trim())
  }
  const earliest = new Map<string, PantryRow>()
  for (const item of pantryItems) {
    const key = matchKey(item.name)
    // Usable up to and including the expiry date; YYYY-MM-DD compares as text.
    if (!wanted.has(key) || item.expiresOn < today) continue
    const current = earliest.get(key)
    if (current === undefined || item.expiresOn < current.expiresOn) earliest.set(key, item)
  }
  const missing = [...wanted].filter(([key]) => !earliest.has(key)).map(([, name]) => name)
  return { items: [...earliest.values()], missing }
}

export type CookedOutcome =
  | { kind: 'not-found' }
  | { kind: 'incomplete'; missing: string[] }
  | { kind: 'cooked'; removed: PantryRow[] }

// AC6: only a recipe with every non-basic ingredient usable can be marked as cooked.
export async function markCooked(recipeId: number): Promise<CookedOutcome> {
  return prisma.$transaction(async (tx) => {
    const recipe = await tx.recipe.findUnique({
      where: { id: recipeId },
      include: { ingredients: true },
    })
    if (recipe === null) return { kind: 'not-found' }

    const pantryItems = await tx.pantryItem.findMany({
      select: { id: true, name: true, expiresOn: true },
      orderBy: { id: 'asc' },
    })
    const { items, missing } = pickItemsToRemove(
      recipe.ingredients.map((i) => i.name),
      pantryItems,
      todayInVietnam(),
    )
    if (missing.length > 0) return { kind: 'incomplete', missing }

    await tx.pantryItem.deleteMany({ where: { id: { in: items.map((i) => i.id) } } })
    return { kind: 'cooked', removed: items }
  })
}
