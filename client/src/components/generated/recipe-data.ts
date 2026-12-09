export type Recipe = {
  id: string
  name: string
  category: string
  minutes: number
  servings: number
  status: 'ready' | 'missing' | 'expired'
  missingIngredient?: string
  ingredients: { name: string; expires: string; expired?: boolean }[]
}

export const recipes: Recipe[] = [
  {
    id: 'canh-trung',
    name: 'Canh trứng',
    category: 'Starter',
    minutes: 15,
    servings: 2,
    status: 'ready',
    ingredients: [{ name: 'trứng', expires: '05/12/2026' }],
  },
  {
    id: 'trung-chien-hanh-la',
    name: 'Trứng chiên hành lá',
    category: 'Starter',
    minutes: 10,
    servings: 2,
    status: 'missing',
    missingIngredient: 'hành lá',
    ingredients: [{ name: 'trứng', expires: '05/12/2026' }],
  },
  {
    id: 'bo-xao-hanh-tay',
    name: 'Bò xào hành tây',
    category: 'Main',
    minutes: 20,
    servings: 2,
    status: 'expired',
    missingIngredient: 'hành tây',
    ingredients: [{ name: 'thịt bò', expires: '07/12/2026' }],
  },
]

export const pantryIngredients = [
  { name: 'trứng', amount: '4 quả', expires: '05/12/2026', daysLeft: 1 },
  { name: 'thịt bò', amount: '250 g', expires: '07/12/2026', daysLeft: 3 },
  { name: 'nước mắm', amount: '1 chai', expires: '18/12/2026', daysLeft: 14 },
]
