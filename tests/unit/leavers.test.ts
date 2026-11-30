import { expect, it } from 'vitest'
import { findLeavers } from '@/features/presence/admin/leavers'
import { novemberGrid } from '../support/presenceGrid'

const upTo = (last: number) =>
  Object.fromEntries(
    [2, 3, 4, 5, 6, 9, 10, 12, 13, 16, 17, 18, 19, 20, 23, 24, 25]
      .filter((day) => day <= last)
      .map((day) => [day, 'P']),
  )

it('points out who stopped well before the team, or never filled', () => {
  const grid = novemberGrid({
    'Camille Martin': upTo(25),
    'Lucas Bernard': upTo(6),
    'Julien Mattiussi': upTo(20),
    'Anne Absente': {},
  })

  expect(findLeavers(grid)).toEqual([
    { name: 'Lucas Bernard', lastDay: '2026-11-06' },
    { name: 'Anne Absente', lastDay: null },
  ])
})

it('says nothing when nobody filled anything yet', () => {
  expect(findLeavers(novemberGrid({ 'Camille Martin': {} }))).toEqual([])
})
