import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Recipe } from '../types/recipe'
import { RecipeDetail } from './recipe-detail'

function makeRecipe(isStarter: boolean): Recipe {
  return {
    id: 1,
    name: 'Trứng chiên hành lá',
    cookTimeMinutes: 10,
    servings: 2,
    steps: 'Chiên trứng.',
    isStarter,
    createdAt: '2026-12-03T00:00:00.000Z',
    ingredients: [{ id: 1, recipeId: 1, name: 'trứng', amount: '3 quả' }],
  }
}

const noop = () => {}

describe('RecipeDetail – US-05', () => {
  it('AC2: a starter recipe has no Edit or Delete action, my own recipe has both', () => {
    const { unmount } = render(
      <RecipeDetail recipe={makeRecipe(true)} onBack={noop} onEdit={noop} onDelete={noop} />,
    )
    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
    unmount()

    // Same component with an own recipe, so the test fails if the buttons are simply gone for everyone.
    render(<RecipeDetail recipe={makeRecipe(false)} onBack={noop} onEdit={noop} onDelete={noop} />)
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument()
  })
})
