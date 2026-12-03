import { Prisma } from '@prisma/client'
import { prisma } from '../prisma-client.js'
import type { PantryItemInput } from '../routes/pantry-item-schema.js'

// Soonest expiry first. YYYY-MM-DD strings sort in date order.
export function listPantryItems() {
  return prisma.pantryItem.findMany({ orderBy: [{ expiresOn: 'asc' }, { id: 'asc' }] })
}

export function createPantryItem(input: PantryItemInput) {
  return prisma.pantryItem.create({ data: input })
}

export async function updatePantryItem(id: number, input: PantryItemInput) {
  try {
    return await prisma.pantryItem.update({ where: { id }, data: input })
  } catch (error) {
    // P2025: the record to update does not exist.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') return null
    throw error
  }
}

export async function deletePantryItem(id: number): Promise<boolean> {
  const { count } = await prisma.pantryItem.deleteMany({ where: { id } })
  return count > 0
}
