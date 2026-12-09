import { render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Suggestion } from '../types/suggestion'
import { SuggestionsPage } from './suggestions'

// Card UI (Lab 06): groups, amber expiry badge, Starter badge. The order itself is covered by
// suggestions-order.test.tsx; the server decides it (US-04).
const MIXED: Suggestion[] = [
  {
    recipeId: 7,
    name: 'Trứng xào cà chua',
    isStarter: false,
    complete: true,
    missing: null,
    // Not sorted by date on purpose: the badge must still show the soonest one.
    uses: [
      { name: 'cà chua', expiresOn: '2026-12-03' },
      { name: 'trứng', expiresOn: '2026-12-02' },
    ],
  },
  {
    recipeId: 2,
    name: 'Bò xào',
    isStarter: true,
    complete: true,
    missing: null,
    uses: [{ name: 'thịt bò', expiresOn: '2026-12-05' }],
  },
  {
    recipeId: 5,
    name: 'Canh rau',
    isStarter: false,
    complete: false,
    missing: { name: 'rau muống', reason: 'not-available' },
    uses: [],
  },
]

function mockSuggestions(suggestions: Suggestion[]) {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json(suggestions)))
}

function cardOf(name: string): HTMLElement {
  const card = screen.getByText(name).closest('li')
  if (card === null) throw new Error(`No card for ${name}`)
  return card
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('SuggestionsPage cards', () => {
  it('puts complete recipes under "Ready to cook" and the others under "Almost there"', async () => {
    mockSuggestions(MIXED)

    render(<SuggestionsPage />)

    const ready = await screen.findByRole('region', { name: 'Ready to cook' })
    const almost = screen.getByRole('region', { name: 'Almost there' })
    const names = (group: HTMLElement) =>
      Array.from(group.querySelectorAll('.suggestion-list > li > strong')).map((el) => el.textContent)
    expect(names(ready)).toEqual(['Trứng xào cà chua', 'Bò xào'])
    expect(names(almost)).toEqual(['Canh rau'])
  })

  it('shows the soonest expiry date of the used ingredients in the amber badge', async () => {
    mockSuggestions(MIXED)

    render(<SuggestionsPage />)

    await screen.findByText('Trứng xào cà chua')
    expect(within(cardOf('Trứng xào cà chua')).getByText('Expires 02/12/2026')).toBeInTheDocument()
    expect(within(cardOf('Bò xào')).getByText('Expires 05/12/2026')).toBeInTheDocument()
    // No used ingredients → no badge.
    expect(within(cardOf('Canh rau')).queryByText(/^Expires/)).toBeNull()
  })

  it('shows the Starter badge only on starter recipes', async () => {
    mockSuggestions(MIXED)

    render(<SuggestionsPage />)

    await screen.findByText('Bò xào')
    expect(within(cardOf('Bò xào')).getByText('Starter')).toBeInTheDocument()
    expect(within(cardOf('Trứng xào cà chua')).queryByText('Starter')).toBeNull()
    expect(within(cardOf('Canh rau')).queryByText('Starter')).toBeNull()
  })

  it('hides a group that has no recipes', async () => {
    mockSuggestions(MIXED.filter((s) => s.complete))

    render(<SuggestionsPage />)

    expect(await screen.findByRole('heading', { name: 'Ready to cook' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Almost there' })).toBeNull()
  })
})
