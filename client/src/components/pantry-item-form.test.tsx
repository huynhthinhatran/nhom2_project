import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PantryItemForm } from './pantry-item-form'

describe('PantryItemForm – US-02', () => {
  it('AC2: an empty expiry date shows "Expiry date is required" and nothing is sent', () => {
    const onSave = vi.fn(async () => {})
    render(<PantryItemForm onSave={onSave} />)

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'trứng' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add ingredient' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Expiry date is required')
    expect(onSave).not.toHaveBeenCalled()
  })
})
