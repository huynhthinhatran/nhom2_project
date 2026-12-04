import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Suggestion } from '../types/suggestion'
import { SuggestionsPage } from './suggestions'

function mockSuggestions(suggestions: Suggestion[]) {
  const fetchMock = vi.fn(async () => Response.json(suggestions))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('SuggestionsPage (US-03)', () => {
  it('AC2: shows the empty-state text when nothing matches', async () => {
    const fetchMock = mockSuggestions([])

    render(<SuggestionsPage />)

    expect(await screen.findByText('No recipe matches your ingredients yet')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/suggestions')
  })

  it('AC3 + AC5: names the missing ingredient and says when it expired', async () => {
    mockSuggestions([
      {
        recipeId: 1,
        name: 'Trứng xào cà chua',
        isStarter: false,
        complete: false,
        missing: { name: 'cà chua', reason: 'expired' },
        uses: [{ name: 'trứng', expiresOn: '2026-12-05' }],
      },
      {
        recipeId: 2,
        name: 'Canh rau',
        isStarter: false,
        complete: false,
        missing: { name: 'rau muống', reason: 'not-available' },
        uses: [{ name: 'thịt băm', expiresOn: '2026-12-03' }],
      },
    ])

    render(<SuggestionsPage />)

    expect(await screen.findByText(/Missing: cà chua \(expired\)/)).toBeInTheDocument()
    expect(screen.getByText(/Missing: rau muống$/)).toBeInTheDocument()
  })

  it('shows a complete dish and the expiry date of each ingredient it uses as dd/mm/yyyy', async () => {
    mockSuggestions([
      {
        recipeId: 3,
        name: 'Trứng luộc',
        isStarter: true,
        complete: true,
        missing: null,
        uses: [{ name: 'trứng', expiresOn: '2026-12-01' }],
      },
    ])

    render(<SuggestionsPage />)

    expect(await screen.findByText('Trứng luộc')).toBeInTheDocument()
    expect(screen.getByText(/You have everything/)).toBeInTheDocument()
    expect(screen.getByText('trứng: expires 01/12/2026')).toBeInTheDocument()
  })
})
