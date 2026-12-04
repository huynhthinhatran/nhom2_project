import { render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Suggestion } from '../types/suggestion'
import { SuggestionsPage } from './suggestions'

// The server decides the order (US-04); the page must show it unchanged.
const ORDERED: Suggestion[] = [
  {
    recipeId: 7,
    name: 'Trứng xào cà chua',
    isStarter: false,
    complete: true,
    missing: null,
    uses: [
      { name: 'trứng', expiresOn: '2026-12-02' },
      { name: 'cà chua', expiresOn: '2026-12-03' },
    ],
  },
  {
    recipeId: 2,
    name: 'Bò xào',
    isStarter: false,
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
    uses: [{ name: 'thịt băm', expiresOn: '2026-12-02' }],
  },
]

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('SuggestionsPage (US-04)', () => {
  it('shows the suggestions in the order the API returns them', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(ORDERED)))

    const { container } = render(<SuggestionsPage />)

    await screen.findByText('Trứng xào cà chua')
    const shown = Array.from(container.querySelectorAll('.suggestion-list > li > strong')).map(
      (el) => el.textContent,
    )
    expect(shown).toEqual(['Trứng xào cà chua', 'Bò xào', 'Canh rau'])
  })

  it('AC2: shows the expiry date of each of my ingredients a recipe uses, as dd/mm/yyyy', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(ORDERED)))

    render(<SuggestionsPage />)

    const item = (await screen.findByText('Trứng xào cà chua')).closest('li')
    expect(item).not.toBeNull()
    const inItem = within(item as HTMLElement)
    expect(inItem.getByText('trứng: expires 02/12/2026')).toBeInTheDocument()
    expect(inItem.getByText('cà chua: expires 03/12/2026')).toBeInTheDocument()
  })
})
