import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Suggestion } from '../types/suggestion'
import { SuggestionsPage } from './suggestions'

// US-06 "I cooked this" on the Suggestions page (AC5).
const PHO: Suggestion = {
  recipeId: 8,
  name: 'Phở bò',
  isStarter: false,
  complete: false,
  missing: { name: 'bánh phở', reason: 'not-available' },
  uses: [{ name: 'thịt bò', expiresOn: '2026-12-04' }],
}

const NOODLES: Suggestion = {
  recipeId: 9,
  name: 'Mì xào',
  isStarter: false,
  complete: true,
  missing: null,
  uses: [{ name: 'mì', expiresOn: '2026-12-05' }],
}

const OMELETTE: Suggestion = {
  recipeId: 7,
  name: 'Trứng xào cà chua',
  isStarter: false,
  complete: true,
  missing: null,
  uses: [
    { name: 'trứng', expiresOn: '2026-12-02' },
    { name: 'cà chua', expiresOn: '2026-12-03' },
  ],
}

interface Call {
  url: string
  method: string
}

// GET /api/suggestions returns `lists` one after another; POST .../cooked returns `cooked`.
function mockApi(lists: Suggestion[][], cooked: Response) {
  const calls: Call[] = []
  let listIndex = 0
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const method = init?.method ?? 'GET'
      calls.push({ url, method })
      if (method === 'POST') return cooked.clone()
      const list = lists[Math.min(listIndex, lists.length - 1)] ?? []
      listIndex += 1
      return Response.json(list)
    }),
  )
  return calls
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('SuggestionsPage – I cooked this', () => {
  it('shows an "I cooked this" button on a "Ready to cook" card, named after the recipe', async () => {
    mockApi([[OMELETTE]], Response.json({ removed: [] }))

    render(<SuggestionsPage />)

    expect(
      await screen.findByRole('button', { name: 'I cooked Trứng xào cà chua' }),
    ).toHaveTextContent('I cooked this')
  })

  it('AC5: posts to the API, shows what was removed and reloads the suggestions', async () => {
    const calls = mockApi(
      [[OMELETTE], []],
      Response.json({
        removed: [
          { id: 1, name: 'trứng', expiresOn: '2026-12-02' },
          { id: 2, name: 'cà chua', expiresOn: '2026-12-03' },
        ],
      }),
    )
    render(<SuggestionsPage />)

    fireEvent.click(await screen.findByRole('button', { name: 'I cooked Trứng xào cà chua' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Removed: trứng, cà chua')
    expect(await screen.findByText('No recipe matches your ingredients yet')).toBeInTheDocument()
    expect(calls).toContainEqual({ url: '/api/recipes/7/cooked', method: 'POST' })
    expect(calls.filter((c) => c.method === 'GET')).toHaveLength(2)
  })

  it('says so when nothing was removed', async () => {
    mockApi([[OMELETTE]], Response.json({ removed: [] }))
    render(<SuggestionsPage />)

    fireEvent.click(await screen.findByRole('button', { name: 'I cooked Trứng xào cà chua' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Nothing was removed')
  })

  it('shows the server error and keeps the card when the request fails', async () => {
    mockApi([[OMELETTE]], Response.json({ error: 'Recipe not found' }, { status: 404 }))
    render(<SuggestionsPage />)

    fireEvent.click(await screen.findByRole('button', { name: 'I cooked Trứng xào cà chua' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Recipe not found')
    const card = screen.getByText('Trứng xào cà chua').closest('li')
    expect(card).not.toBeNull()
    expect(
      within(card as HTMLElement).getByRole('button', { name: 'I cooked Trứng xào cà chua' }),
    ).toBeEnabled()
  })

  it('sends a JSON body, so the server can reject cross-site form posts', async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
      init?.method === 'POST' ? Response.json({ removed: [] }) : Response.json([OMELETTE]),
    )
    vi.stubGlobal('fetch', fetchMock)
    render(<SuggestionsPage />)

    fireEvent.click(await screen.findByRole('button', { name: 'I cooked Trứng xào cà chua' }))

    await screen.findByRole('status')
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')
    expect(post?.[1]?.headers).toEqual({ 'Content-Type': 'application/json' })
    expect(post?.[1]?.body).toBe('{}')
  })

  it('AC6: an "Almost there" card has no "I cooked this" button', async () => {
    mockApi([[OMELETTE, PHO]], Response.json({ removed: [] }))
    render(<SuggestionsPage />)

    await screen.findByText('Phở bò')
    const card = screen.getByText('Phở bò').closest('li')
    expect(within(card as HTMLElement).queryByRole('button')).toBeNull()
    expect(screen.getAllByRole('button', { name: /^I cooked / })).toHaveLength(1)
  })

  it('disables every "I cooked this" button while a request is running', async () => {
    let finish: (r: Response) => void = () => undefined
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init?: RequestInit) =>
        init?.method === 'POST'
          ? new Promise<Response>((resolve) => {
              finish = resolve
            })
          : Response.json([OMELETTE, NOODLES]),
      ),
    )
    render(<SuggestionsPage />)

    fireEvent.click(await screen.findByRole('button', { name: 'I cooked Trứng xào cà chua' }))

    expect(screen.getByRole('button', { name: 'I cooked Trứng xào cà chua' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'I cooked Mì xào' })).toBeDisabled()
    finish(Response.json({ removed: [] }))
    expect(await screen.findByRole('status')).toHaveTextContent('Nothing was removed')
    expect(screen.getByRole('button', { name: 'I cooked Mì xào' })).toBeEnabled()
  })

  it('shows what was removed and an error when the reload after cooking fails', async () => {
    let gets = 0
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init?: RequestInit) => {
        if (init?.method === 'POST') {
          return Response.json({ removed: [{ id: 1, name: 'trứng', expiresOn: '2026-12-02' }] })
        }
        gets += 1
        return gets === 1
          ? Response.json([OMELETTE])
          : Response.json({ error: 'Database is busy' }, { status: 500 })
      }),
    )
    render(<SuggestionsPage />)

    fireEvent.click(await screen.findByRole('button', { name: 'I cooked Trứng xào cà chua' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Removed: trứng')
    expect(await screen.findByRole('alert')).toHaveTextContent(/./)
  })
})
