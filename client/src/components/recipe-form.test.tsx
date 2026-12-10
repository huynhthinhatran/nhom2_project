import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { RecipeForm } from './recipe-form'

describe('RecipeForm – US-01', () => {
  it('AC2: a blank name shows "Name is required" and nothing is sent to the server', () => {
    const onSave = vi.fn(async () => {})
    render(<RecipeForm onSave={onSave} onCancel={() => {}} />)

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: '   ' } })
    fireEvent.change(screen.getByLabelText('Ingredient name 1'), { target: { value: 'trứng' } })
    fireEvent.change(screen.getByLabelText('Steps'), { target: { value: 'Chiên trứng.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Name is required')
    expect(onSave).not.toHaveBeenCalled()
  })
})
