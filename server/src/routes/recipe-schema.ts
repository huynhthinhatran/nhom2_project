import { z } from 'zod'

export const MAX_INT = 2147483647 // Prisma Int is 32-bit

// Size limits (Lab 07 security fix 3): without them one request could store ~100 KB of text,
// and many requests could fill the database and slow down the Suggestions matching.
export const MAX_NAME_LENGTH = 100
export const MAX_STEPS_LENGTH = 5000
export const MAX_AMOUNT_LENGTH = 50
export const MAX_INGREDIENTS = 50

const requiredText = (message: string, label: string, max: number) =>
  z.string(message).trim().min(1, message).max(max, `${label} must be at most ${max} characters`)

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
    name: requiredText('Ingredient name is required', 'Ingredient name', MAX_NAME_LENGTH),
    // Not trimmed: the amount is shown exactly as it was entered.
    amount: z
      .string('Ingredient amount must be text')
      .max(MAX_AMOUNT_LENGTH, `Ingredient amount must be at most ${MAX_AMOUNT_LENGTH} characters`)
      .default(''),
  },
  'Each ingredient must be an object',
)

// Unknown keys such as isStarter are dropped. Name is first so its error is reported first.
export const recipeSchema = z.object(
  {
    name: requiredText('Name is required', 'Name', MAX_NAME_LENGTH),
    cookTimeMinutes: optionalPositiveInt('Cook time'),
    servings: optionalPositiveInt('Servings'),
    ingredients: z
      .array(ingredientSchema, 'At least one ingredient is required')
      .min(1, 'At least one ingredient is required')
      .max(MAX_INGREDIENTS, `A recipe can have at most ${MAX_INGREDIENTS} ingredients`),
    steps: requiredText('Steps are required', 'Steps', MAX_STEPS_LENGTH),
  },
  'Request body must be a JSON object',
)

export type RecipeInput = z.infer<typeof recipeSchema>
