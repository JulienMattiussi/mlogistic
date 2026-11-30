import { describe, expect, it } from 'vitest'
import {
  findMonthTab,
  peopleBlock,
  peopleOf,
  presentRowOf,
  readPresenceMonth,
} from '@/features/presence/month'
import { novemberGrid } from '../support/presenceGrid'

const TABS = ['Décembre', 'Novembre', 'Aout', 'Janvier', 'JOURS-FERIES']

describe('findMonthTab', () => {
  it('matches the French month name, with or without its accent', () => {
    expect(findMonthTab(TABS, 10)).toBe('Novembre')
    expect(findMonthTab(TABS, 7)).toBe('Aout')
    expect(findMonthTab(TABS, 11)).toBe('Décembre')
    expect(findMonthTab(TABS, 2)).toBeNull()
  })
})

describe('peopleOf', () => {
  it('lists the names from row 4 down to the first empty one', () => {
    const grid = novemberGrid({ 'Camille Martin': {}, 'Julien Mattiussi': {} })
    expect(peopleOf(grid)).toEqual([
      { name: 'Camille Martin', row: 3 },
      { name: 'Julien Mattiussi', row: 4 },
    ])
  })
})

describe('readPresenceMonth', () => {
  const grid = novemberGrid({
    'Camille Martin': { 2: 'T' },
    'Julien Mattiussi': { 2: 'p', 3: 'p/t', 4: 'a' },
  })

  it('finds the person whatever the case and accents, with a cell per day', () => {
    const month = readPresenceMonth('Novembre', grid, '  julien MATTIUSSI ', 2026, 10)

    expect(month.person).toBe('Julien Mattiussi')
    expect(month.personCell).toBe('A5')
    expect(month.days).toHaveLength(30)
    expect(month.days[0]).toEqual({
      date: '2026-11-01',
      workday: false,
      cell: 'B5',
      value: { kind: 'empty' },
    })
    expect(month.days[1]).toEqual({
      date: '2026-11-02',
      workday: true,
      cell: 'C5',
      value: { kind: 'full', code: 'P' },
    })
    expect(month.days[2]!.value).toEqual({ kind: 'half', morning: 'P', afternoon: 'T' })
    expect(month.days[10]!.workday).toBe(false)
    expect(month.days[29]!.cell).toBe('AE5')
  })

  it('says when the name is not in the tab', () => {
    expect(() => readPresenceMonth('Novembre', grid, 'Jane Doe', 2026, 10)).toThrow(
      '« Jane Doe » n’est pas dans l’onglet Novembre',
    )
  })

  it('refuses a tab of another year (last year’s file still in the settings)', () => {
    expect(() => readPresenceMonth('Novembre', grid, 'Julien Mattiussi', 2027, 10)).toThrow(
      'L’onglet Novembre n’est pas celui de novembre 2027',
    )
  })
})

describe('presentRowOf', () => {
  it('finds the « Présents au bureau » row under the people', () => {
    expect(presentRowOf(novemberGrid({ 'Camille Martin': {}, 'Julien Mattiussi': {} }))).toBe(6)
    expect(presentRowOf([[], [], [], ['Julien']])).toBeNull()
  })
})

describe('peopleBlock', () => {
  it('goes past an empty row left by hand, down to « Présents au bureau »', () => {
    const grid = novemberGrid({ 'Camille Martin': {}, '': {}, 'Julien Mattiussi': {} })
    expect(peopleBlock(grid)).toEqual({
      people: [
        { name: 'Camille Martin', row: 3 },
        { name: 'Julien Mattiussi', row: 5 },
      ],
      end: 6,
      blankRows: [4],
    })
  })

  it('stops at two empty rows when « Présents au bureau » is missing', () => {
    const grid = [[], [], [], ['Camille'], [], [], ['Légende']]
    expect(peopleBlock(grid)).toEqual({
      people: [{ name: 'Camille', row: 3 }],
      end: 4,
      blankRows: [],
    })
  })

  it('finds the user under an empty row', () => {
    const grid = novemberGrid({ 'Camille Martin': {}, '': {}, 'Julien Mattiussi': { 2: 'T' } })
    const month = readPresenceMonth('Novembre', grid, 'Julien Mattiussi', 2026, 10)
    expect(month.personCell).toBe('A6')
    expect(month.days[1]!.value).toEqual({ kind: 'full', code: 'T' })
  })
})
