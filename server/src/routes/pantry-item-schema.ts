import { z } from 'zod'
import { MAX_NAME_LENGTH } from './recipe-schema.js'

const requiredText = (message: string) => z.string(message).trim().min(1, message)

// Names are kept as typed (only trimmed). Matching rules for suggestions live in US-03.
export const pantryItemSchema = z.object(
  {
    name: requiredText('Name is required').max(
      MAX_NAME_LENGTH,
      `Name must be at most ${MAX_NAME_LENGTH} characters`,
    ),
    // A calendar date with no time zone, e.g. "2026-12-03". z.iso.date() rejects days like 2026-02-30.
    expiresOn: requiredText('Expiry date is required').pipe(
      z.iso.date('Expiry date must be a valid date (YYYY-MM-DD)'),
    ),
  },
  'Request body must be a JSON object',
)

export type PantryItemInput = z.infer<typeof pantryItemSchema>
