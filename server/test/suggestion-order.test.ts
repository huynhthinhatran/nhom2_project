// US-04 order as a pure function (no database, no clock). Written before the implementation.
import { describe, expect, it } from 'vitest'
import type { Suggestion } from '../src/services/suggestion-rules.js'
import { orderSuggestions } from '../src/services/suggestion-order.js'

let nextId = 1

function suggestion(name: string, missing: number, dates: string[], recipeId = nextId++): Suggestion {
  return {
    recipeId,
    name,
    isStarter: false,
    complete: missing === 0,
    missing: missing === 0 ? null : { name: 'hành tây', reason: 'not-available' },
    uses: dates.map((expiresOn, i) => ({ name: `ingredient ${i + 1}`, expiresOn })),
  }
}

function names(list: Suggestion[]): string[] {
  return list.map((s) => s.name)
}

describe('orderSuggestions – US-04', () => {
  it('AC3: P, Q, R, S from the PRD table come out as R, S, P, Q', () => {
    const input = [
      suggestion('P', 0, ['2026-12-05']),
      suggestion('Q', 1, ['2026-12-02']),
      suggestion('R', 0, ['2026-12-02', '2026-12-03']),
      suggestion('S', 0, ['2026-12-02']),
    ]

    expect(names(orderSuggestions(input))).toEqual(['R', 'S', 'P', 'Q'])
  })

  it('compares dates from the soonest, whatever order the uses are listed in', () => {
    const input = [
      suggestion('A', 0, ['2026-12-09', '2026-12-02']), // soonest 02/12, then 09/12
      suggestion('B', 0, ['2026-12-04', '2026-12-02']), // soonest 02/12, then 04/12
    ]

    expect(names(orderSuggestions(input))).toEqual(['B', 'A'])
  })

  it('orders names as in Vietnamese, ignoring upper/lower case', () => {
    const date = ['2026-12-03']
    const input = [
      suggestion('Canh trứng', 0, date),
      suggestion('bò kho', 0, date),
      suggestion('Bánh trứng', 0, date),
      suggestion('Ăn liền trứng', 0, date),
    ]

    expect(names(orderSuggestions(input))).toEqual(['Ăn liền trứng', 'Bánh trứng', 'bò kho', 'Canh trứng'])
  })

  it('keeps the id order when two recipes have the same name and dates', () => {
    const input = [
      suggestion('Trứng chiên', 0, ['2026-12-03'], 9),
      suggestion('Trứng chiên', 0, ['2026-12-03'], 4),
    ]

    expect(orderSuggestions(input).map((s) => s.recipeId)).toEqual([4, 9])
  })

  it('does not change the array it is given', () => {
    const input = [suggestion('Y', 0, ['2026-12-05']), suggestion('X', 0, ['2026-12-02'])]

    orderSuggestions(input)

    expect(names(input)).toEqual(['Y', 'X'])
  })
})
