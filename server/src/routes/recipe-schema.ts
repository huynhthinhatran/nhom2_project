import { z } from 'zod'

export const MAX_INT = 2147483647 // Prisma Int is 32-bit

const requiredText = (message: string) => z.string(message).trim().min(1, message)

const optionalPositiveInt = (label: string) => {
  const message = `${label} must be a positive whole number`
  return z
    .number(message)
    .int(message)
    .positive(message)
    .max(MAX_INT, `${label} is too large`)
    .nullish()
    .transform((value) => value ?? null)
}

const ingredientSchema = z.object(
  {
    name: requiredText('Ingredient name is required'),
    // Not trimmed: the amount is shown exactly as it was entered.
    amount: z.string('Ingredient amount must be text').default(''),
  },
  'Each ingredient must be an object',
)

// Unknown keys such as isStarter are dropped. Name is first so its error is reported first.
export const recipeSchema = z.object(
  {
    name: requiredText('Name is required'),
    cookTimeMinutes: optionalPositiveInt('Cook time'),
    servings: optionalPositiveInt('Servings'),
    ingredients: z
      .array(ingredientSchema, 'At least one ingredient is required')
      .min(1, 'At least one ingredient is required'),
    steps: requiredText('Steps are required'),
  },
  'Request body must be a JSON object',
)

export type RecipeInput = z.infer<typeof recipeSchema>
