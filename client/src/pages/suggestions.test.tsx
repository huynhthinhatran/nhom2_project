import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Suggestion } from '../types/suggestion'
import { SuggestionsPage } from './suggestions'

function suggestion(id: number, name: string, missing: Suggestion['missing']): Suggestion {
  return {
    recipe: { id, name, cookTimeMinutes: 10, servings: 2, steps: '1. Nấu.', isStarter: false, ingredients: [] },
    missing,
    matchedIngredients: [{ name: 'trứng', expiresOn: '2026-12-05' }],
  }
}

describe('SuggestionsPage', () => {
  it('shows the empty message when no recipe matches', async () => {
    const fetchMock = vi.fn(async () => Response.json([]))
    vi.stubGlobal('fetch', fetchMock)

    render(<SuggestionsPage />)

    expect(await screen.findByText('No recipe matches your ingredients yet')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/suggestions', expect.anything())
  })

  it('shows complete recipes and the missing or expired ingredient', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json([
          suggestion(1, 'Trứng luộc', []),
          suggestion(2, 'Trứng xào cà chua', [{ name: 'cà chua', reason: 'missing' }]),
          suggestion(3, 'Canh cà chua trứng', [{ name: 'cà chua', reason: 'expired' }]),
        ]),
      ),
    )

    render(<SuggestionsPage />)

    const complete = await screen.findByText('Trứng luộc')
    expect(complete.closest('li')).toHaveTextContent('Complete')
    expect(screen.getByText('Trứng xào cà chua').closest('li')).toHaveTextContent('Missing: cà chua')
    expect(screen.getByText('Trứng xào cà chua').closest('li')).not.toHaveTextContent('expired')
    expect(screen.getByText('Canh cà chua trứng').closest('li')).toHaveTextContent('Missing: cà chua (expired)')
    expect(screen.queryByText('No recipe matches your ingredients yet')).not.toBeInTheDocument()
  })

  it('shows the server error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'Internal server error' }, { status: 500 })))

    render(<SuggestionsPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Internal server error')
  })
})
