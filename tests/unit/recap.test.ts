import { describe, expect, it } from 'vitest'
import { lastArchived } from '@/features/bike/history'
import { formatClaim } from '@/features/bike/format'
import { recapOf, recapText, recapTitle } from '@/features/bike/recap'
import { serialOf } from '@/lib/dates'

/** An Historique of November 2026 (A1:D41): rides on the 2nd and 3rd, the 31st row on Dec 1st. */
function november(mark: string | number = 'x'): unknown[][] {
  const block: unknown[][] = [
    ['', '', 'Nombre jours', 2],
    [],
    ['', '', 'Km', 19.6],
    [],
    ['', '', 'Euros', 4.9],
  ]
  while (block.length < 10) block.push([])
  for (let day = 1; day <= 31; day++) {
    const date = day <= 30 ? serialOf(2026, 10, day) : serialOf(2026, 11, 1)
    block.push([day, date, date, day === 2 || day === 3 ? mark : ''])
  }
  return block
}

describe('recapOf', () => {
  it('reads the totals and the month’s own days', () => {
    const recap = recapOf(november(), 2026, 10)
    expect(recap.totals).toEqual({ days: 2, km: 19.6, euros: 4.9 })
    expect(recap.days).toHaveLength(30)
    expect(recap.days.filter((day) => day.ridden).map((day) => day.date)).toEqual([
      '2026-11-02',
      '2026-11-03',
    ])
  })

  it('takes the 1 of older months for a ride', () => {
    expect(recapOf(november(1), 2026, 10).days.filter((day) => day.ridden)).toHaveLength(2)
  })
})

describe('recapText', () => {
  const recap = recapOf(november(), 2026, 10)
  // Intl puts no-break spaces before the euro sign.
  const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ')
  const summary = [
    '**Trajets vélo de novembre 2026**',
    '-# Julien Mattiussi (2 jours)',
    '```Julien MATTIUSSI: 19,6km soit 4,90euros```',
  ].join('\n')

  it('puts the summary under the message, always', () => {
    expect(plain(recapText('Coucou Alex', recap, 'Julien Mattiussi'))).toBe(
      `Coucou Alex\n\n${summary}`,
    )
  })

  it('falls back on the default message', () => {
    expect(plain(recapText('  ', recap, 'Julien Mattiussi'))).toBe(
      `Bonjour, voici mes trajets vélo du mois.\n\n${summary}`,
    )
  })
})

it('elides before a vowel in the title', () => {
  expect(recapTitle(2026, 9)).toBe('Trajets vélo d’octobre 2026')
  expect(recapTitle(2026, 7)).toBe('Trajets vélo d’août 2026')
  expect(recapTitle(2026, 10)).toBe('Trajets vélo de novembre 2026')
})

it('writes the claim line in the team’s form, last name in capitals', () => {
  expect(formatClaim('Julien Mattiussi', { days: 17, km: 78.2, euros: 19.55 })).toBe(
    'Julien MATTIUSSI: 78,2km soit 19,55euros',
  )
  expect(formatClaim('Anne de la Tour', { days: 2, km: 1234, euros: 5 })).toBe(
    'Anne DE LA TOUR: 1234km soit 5,00euros',
  )
})

describe('lastArchived', () => {
  it('is the latest Historique’s month, none without one', () => {
    expect(
      lastArchived([
        { title: 'Calculs', sheetId: 1 },
        { title: 'Historique 11-2026', sheetId: 2 },
        { title: 'Historique 10-2026', sheetId: 3 },
      ]),
    ).toEqual({ year: 2026, month: 10 })
    expect(lastArchived([{ title: 'Calculs', sheetId: 1 }])).toBeNull()
  })
})
