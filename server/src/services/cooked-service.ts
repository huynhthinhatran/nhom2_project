// US-06 "I cooked this": remove from the pantry the ingredients a recipe used.
// Uses the same name matching and "usable" rules as US-03 (suggestion-rules.ts), so the items
// removed are exactly the ones the suggestion card showed.
import { prisma } from '../prisma-client.js'
import { BASICS, matchKey, todayInVietnam, type PantryInput } from './suggestion-rules.js'

const basicKeys = new Set(BASICS.map(matchKey))

export interface PantryRow extends PantryInput {
  id: number
}

// Pure: for each non-basic recipe ingredient, the earliest usable pantry item with that name.
export function pickItemsToRemove(
  ingredientNames: string[],
  pantryItems: PantryRow[],
  today: string,
): PantryRow[] {
  const wanted = new Set(ingredientNames.map(matchKey).filter((key) => !basicKeys.has(key)))
  const earliest = new Map<string, PantryRow>()
  for (const item of pantryItems) {
    const key = matchKey(item.name)
    // Usable up to and including the expiry date; YYYY-MM-DD compares as text.
    if (!wanted.has(key) || item.expiresOn < today) continue
    const current = earliest.get(key)
    if (current === undefined || item.expiresOn < current.expiresOn) earliest.set(key, item)
  }
  return [...earliest.values()]
}

// Returns null when the recipe does not exist. Otherwise the removed items (may be empty).
export async function markCooked(recipeId: number): Promise<PantryRow[] | null> {
  return prisma.$transaction(async (tx) => {
    const recipe = await tx.recipe.findUnique({
      where: { id: recipeId },
      include: { ingredients: true },
    })
    if (recipe === null) return null

    const pantryItems = await tx.pantryItem.findMany({
      select: { id: true, name: true, expiresOn: true },
      orderBy: { id: 'asc' },
    })
    const toRemove = pickItemsToRemove(
      recipe.ingredients.map((i) => i.name),
      pantryItems,
      todayInVietnam(),
    )
    await tx.pantryItem.deleteMany({ where: { id: { in: toRemove.map((i) => i.id) } } })
    return toRemove
  })
}
