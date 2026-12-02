export interface IngredientInput {
  name: string
  amount: string
}

export interface RecipeInput {
  name: string
  cookTimeMinutes: number | null
  servings: number | null
  steps: string
  ingredients: IngredientInput[]
}

export interface RecipeIngredient extends IngredientInput {
  id: number
  recipeId: number
}

export interface Recipe extends RecipeInput {
  id: number
  isStarter: boolean
  createdAt: string
  ingredients: RecipeIngredient[]
}
