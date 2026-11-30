import { describe, expect, it, vi } from 'vitest'
import { easter, frenchHolidays } from '@/lib/calendar'
import { officialHolidays } from '@/lib/holidaysApi'

/** As calendrier.api.gouv.fr (Etalab) gives them. */
const OFFICIAL: Record<number, Record<string, string>> = {
  2026: { '2026-04-06': 'Lundi de Pâques', '2026-05-14': 'Ascension' },
  2027: { '2027-03-29': 'Lundi de Pâques', '2027-05-06': 'Ascension' },
  2028: { '2028-04-17': 'Lundi de Pâques', '2028-05-25': 'Ascension' },
}

const iso = (year: number, date: { month: number; day: number } | null) =>
  date && `${year}-${String(date.month + 1).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`

describe('frenchHolidays', () => {
  it('finds Easter-based holidays as the official calendar does', () => {
    for (const year of [2026, 2027, 2028]) {
      const byLabel = Object.fromEntries(
        frenchHolidays(year).map((h) => [h.label, iso(year, h.date)]),
      )
      const official = Object.fromEntries(
        Object.entries(OFFICIAL[year]!).map(([date, name]) => [name, date]),
      )
      expect(byLabel['Lundi de Pâques']).toBe(official['Lundi de Pâques'])
      expect(byLabel.Ascension).toBe(official.Ascension)
    }
    expect(easter(2027)).toEqual({ month: 2, day: 28 })
  })

  it('keeps the team’s order, Whit Monday listed but worked', () => {
    const holidays = frenchHolidays(2027)
    expect(holidays).toHaveLength(11)
    expect(holidays[5]).toEqual({ label: 'Pentecôte', date: null })
    expect(iso(2027, holidays[10]!.date)).toBe('2027-12-25')
  })
})

describe('officialHolidays', () => {
  it('takes the official dates, in the team’s order', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              '2027-01-01': '1er janvier',
              '2027-03-29': 'Lundi de Pâques',
              '2027-05-01': '1er mai',
              '2027-05-06': 'Ascension',
              '2027-05-08': '8 mai',
              '2027-05-17': 'Lundi de Pentecôte',
              '2027-07-14': '14 juillet',
              '2027-08-15': 'Assomption',
              '2027-11-01': 'Toussaint',
              '2027-11-11': '11 novembre',
              '2027-12-25': 'Jour de Noël',
            }),
          ),
        ),
      ),
    )
    const { holidays, official } = await officialHolidays(2027)
    expect(official).toBe(true)
    expect(holidays.map((h) => iso(2027, h.date))).toEqual([
      '2027-01-01',
      '2027-03-29',
      '2027-05-01',
      '2027-05-08',
      '2027-05-06',
      null,
      '2027-07-14',
      '2027-08-15',
      '2027-11-01',
      '2027-11-11',
      '2027-12-25',
    ])
  })

  it('computes them when the official calendar cannot be read', async () => {
    const { holidays, official } = await officialHolidays(2027)
    expect(official).toBe(false)
    expect(holidays).toEqual(frenchHolidays(2027))
  })
})
