import { prisma } from '../prisma-client.js'
import { orderSuggestions } from './suggestion-order.js'
import { buildSuggestions, todayInVietnam, type Suggestion } from './suggestion-rules.js'

// US-03: recipes I can cook with my usable ingredients (complete, or missing one).
// US-04: in order – complete first, then soonest expiry dates, then name.
export async function listSuggestions(): Promise<Suggestion[]> {
  const [recipes, pantryItems] = await Promise.all([
    prisma.recipe.findMany({
      include: { ingredients: { orderBy: { id: 'asc' } } },
      orderBy: { id: 'asc' },
    }),
    prisma.pantryItem.findMany(),
  ])
  return orderSuggestions(buildSuggestions(recipes, pantryItems, todayInVietnam()))
}
