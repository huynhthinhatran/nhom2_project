import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Recipe } from '../types/recipe'
import { RecipeList } from './recipe-list'

function makeRecipe(id: number, name: string, isStarter: boolean): Recipe {
  return {
    id,
    name,
    cookTimeMinutes: null,
    servings: null,
    steps: 'Nấu.',
    isStarter,
    createdAt: '2026-12-03T00:00:00.000Z',
    ingredients: [{ id, recipeId: id, name: 'trứng', amount: '' }],
  }
}

const noop = () => {}

describe('RecipeList – US-05', () => {
  it('AC2: a starter row has a Starter label and only View; my own row also has Edit and Delete', () => {
    render(
      <RecipeList
        recipes={[makeRecipe(1, 'Canh cà chua trứng', true), makeRecipe(2, 'Trứng của tôi', false)]}
        onView={noop}
        onEdit={noop}
        onDelete={noop}
      />,
    )
    const [starterRow, ownRow] = screen.getAllByRole('listitem')

    expect(within(starterRow).getByText('Starter')).toBeInTheDocument()
    expect(within(starterRow).getAllByRole('button').map((b) => b.textContent)).toEqual(['View'])
    expect(within(ownRow).getAllByRole('button').map((b) => b.textContent)).toEqual(['View', 'Edit', 'Delete'])
  })
})
