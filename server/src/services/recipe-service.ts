import { Prisma } from '@prisma/client'
import { prisma } from '../prisma-client.js'
import type { RecipeInput } from '../routes/recipe-schema.js'

const withIngredients = {
  ingredients: { orderBy: { id: 'asc' } },
} satisfies Prisma.RecipeInclude

export function listRecipes() {
  return prisma.recipe.findMany({ include: withIngredients, orderBy: { id: 'desc' } })
}

// Starter recipes (US-05) are read-only.
export async function isStarterRecipe(id: number): Promise<boolean> {
  const recipe = await prisma.recipe.findUnique({ where: { id }, select: { isStarter: true } })
  return recipe?.isStarter === true
}

export function getRecipe(id: number) {
  return prisma.recipe.findUnique({ where: { id }, include: withIngredients })
}

export function createRecipe({ ingredients, ...fields }: RecipeInput) {
  return prisma.recipe.create({
    data: { ...fields, ingredients: { create: ingredients } },
    include: withIngredients,
  })
}

// Replaces the recipe and its ingredients. Prisma runs a nested write in one transaction.
export async function updateRecipe(id: number, { ingredients, ...fields }: RecipeInput) {
  try {
    return await prisma.recipe.update({
      where: { id },
      data: { ...fields, ingredients: { deleteMany: {}, create: ingredients } },
      include: withIngredients,
    })
  } catch (error) {
    // P2025: the record to update does not exist.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') return null
    throw error
  }
}

// Ingredients are removed by the cascade in the schema.
export async function deleteRecipe(id: number): Promise<boolean> {
  const { count } = await prisma.recipe.deleteMany({ where: { id } })
  return count > 0
}
