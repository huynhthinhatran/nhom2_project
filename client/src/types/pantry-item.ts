export interface PantryItemInput {
  name: string
  // Calendar date as YYYY-MM-DD
  expiresOn: string
}

export interface PantryItem extends PantryItemInput {
  id: number
  createdAt: string
}
