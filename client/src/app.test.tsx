import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { App } from './app'

describe('App', () => {
  it('shows the title and the Recipes page by default', async () => {
    const fetchMock = vi.fn(async () => Response.json([]))
    vi.stubGlobal('fetch', fetchMock)

    render(<App />)

    expect(screen.getByRole('heading', { name: 'Recipe Book' })).toBeInTheDocument()
    expect(await screen.findByText('No recipes yet.')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/recipes', expect.anything())
  })
})
