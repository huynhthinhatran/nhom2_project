import { describe, expect, it } from 'vitest'
import { formatDate } from './format-date'

describe('formatDate', () => {
  it('turns YYYY-MM-DD into dd/mm/yyyy', () => {
    expect(formatDate('2026-12-03')).toBe('03/12/2026')
  })

  it('returns anything that is not YYYY-MM-DD unchanged', () => {
    expect(formatDate('03/12/2026')).toBe('03/12/2026')
    expect(formatDate('')).toBe('')
  })
})
