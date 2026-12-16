import { describe, expect, it } from 'vitest'
import {
  computedRequests,
  monthDays,
  readBikeMonth,
  rideRequest,
  switchRequest,
  totalsFor,
} from '@/features/bike/calculs'
import {
  archiveRequests,
  historyTitle,
  latestHistory,
  monthBlock,
  monthToFill,
} from '@/features/bike/history'
import { formatTotals } from '@/features/bike/format'
import { mismatches, suggestionOf } from '@/features/bike/suggest'
import { serialOf } from '@/lib/dates'
import { bikeGrid, frozenBikeGrid } from '../support/bikeGrid'

describe('readBikeMonth', () => {
  it('reads the month, its rides and the sheet’s totals', () => {
    const month = readBikeMonth(bikeGrid(2026, 11, [2, 3, 30]))
    expect(month).toMatchObject({ year: 2026, month: 10, kmPerDay: 4.6, rate: 0.25 })
    expect(month.totals).toEqual({ days: 3, km: 13.8, euros: 3.45 })
    expect(month.days).toHaveLength(30)
    expect(month.days[1]).toEqual({ date: '2026-11-02', row: 15, ridden: true })
    expect(month.days.at(-1)).toEqual({ date: '2026-11-30', row: 43, ridden: true })
  })

  it('leaves out row 44 when it holds the next month’s 1st', () => {
    const dates = readBikeMonth(bikeGrid(2026, 11, [])).days.map((day) => day.date)
    expect(dates).not.toContain('2026-12-01')
    expect(readBikeMonth(bikeGrid(2026, 12, [])).days).toHaveLength(31)
  })

  it('refuses a tab that is not the Calculs one', () => {
    expect(() => readBikeMonth([[], []])).toThrow('Ce n’est pas l’onglet Calculs attendu')
  })

  it('reads a copy without formulas, its dates wrong, as the original', () => {
    const { days } = readBikeMonth(frozenBikeGrid(2026, 12, [1, 14], 7))
    expect(days).toEqual(readBikeMonth(bikeGrid(2026, 12, [1, 14])).days)
  })

  it('refuses rows that moved: a ride would land on another day', () => {
    const grid = bikeGrid(2026, 12, [])
    grid.splice(20, 0, [])
    expect(() => readBikeMonth(grid)).toThrow('Ce n’est pas l’onglet Calculs attendu')
  })
})

describe('computedRequests', () => {
  const totals = { days: 2, km: 9.2, euros: 2.3 }
  type Request = {
    updateCells: {
      start: { rowIndex: number; columnIndex: number }
      rows: { values: { userEnteredValue: object }[] }[]
    }
  }

  it('fills in what the lost formulas worked out, the next month’s 1st included', () => {
    const requests = computedRequests(7, [], { year: 2026, month: 10 }, totals) as Request[]
    const at = (row: number, col: number) =>
      requests.find(
        ({ updateCells: { start } }) => start.rowIndex === row - 1 && start.columnIndex === col,
      )?.updateCells.rows[0]!.values[0]!.userEnteredValue
    expect(at(4, 18)).toEqual({ numberValue: 2 })
    expect(at(8, 18)).toEqual({ numberValue: 2.3 })
    expect(at(12, 17)).toEqual({ stringValue: 'novembre' })
    expect(at(15, 16)).toEqual({ numberValue: serialOf(2026, 10, 2) })
    expect(at(15, 17)).toEqual({ stringValue: 'lundi 2' })
    expect(at(44, 16)).toEqual({ numberValue: serialOf(2026, 11, 1) })
  })

  it('never writes over a formula', () => {
    const formulas = Array.from({ length: 44 }, () => Array.from({ length: 19 }, () => '=A1'))
    expect(computedRequests(7, formulas, { year: 2026, month: 10 }, totals)).toEqual([])
  })
})

describe('rideRequest', () => {
  it('writes an x on ridden days and truly empties the others, row 44 included', () => {
    const month = readBikeMonth(bikeGrid(2026, 11, [2]))
    const request = rideRequest(7, month, new Set(['2026-11-03', '2026-11-30'])) as {
      updateCells: { start: object; rows: { values: object[] }[]; fields: string }
    }
    expect(request.updateCells.start).toEqual({ sheetId: 7, rowIndex: 13, columnIndex: 18 })
    expect(request.updateCells.fields).toBe('userEnteredValue')
    const cells = request.updateCells.rows.map(({ values }) => values[0])
    expect(cells).toHaveLength(31)
    expect(cells.slice(0, 3)).toEqual([{}, {}, { userEnteredValue: { stringValue: 'x' } }])
    expect(cells[29]).toEqual({ userEnteredValue: { stringValue: 'x' } })
    expect(cells[30]).toEqual({})
  })
})

describe('totals', () => {
  it('counts like the sheet, and reads in French', () => {
    const totals = totalsFor(17, { kmPerDay: 4.6, rate: 0.25 })
    expect(totals).toEqual({ days: 17, km: 78.2, euros: 19.55 })
    expect(formatTotals(totals)).toBe('17 jours · 78,2 km · 19,55 €')
  })
})

describe('suggestionOf', () => {
  it('rides on a P, even half a day; an S is to decide; the rest does not count', () => {
    expect(suggestionOf({ kind: 'full', code: 'P' })).toBe('ride')
    expect(suggestionOf({ kind: 'half', morning: 'T', afternoon: 'P' })).toBe('ride')
    expect(suggestionOf({ kind: 'full', code: 'S' })).toBe('decide')
    expect(suggestionOf({ kind: 'full', code: 'D' })).toBe('none')
    expect(suggestionOf({ kind: 'empty' })).toBe('none')
  })
})

describe('mismatches', () => {
  it('points out a P not ridden and a T ridden, never an S', () => {
    const suggestions = new Map([
      ['2026-11-02', 'ride'],
      ['2026-11-03', 'none'],
      ['2026-11-04', 'decide'],
      ['2026-11-05', 'ride'],
    ] as const)
    expect(
      mismatches(
        ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05'],
        new Set(['2026-11-03', '2026-11-04', '2026-11-05']),
        new Map(suggestions),
      ),
    ).toEqual(['2026-11-02', '2026-11-03'])
  })
})

describe('month change', () => {
  const tabs = ['Calculs', 'Historique 10-2026', 'Historique 09-2026'].map((title, i) => ({
    title,
    sheetId: i + 1,
  }))

  it('names and finds the Historique tabs, newest first', () => {
    expect(historyTitle(2026, 9)).toBe('Historique 10-2026')
    expect(latestHistory(tabs)).toEqual({ title: 'Historique 10-2026', sheetId: 2 })
  })

  it('lays the new month out, a day per row from row 14', () => {
    const days = monthDays(2026, 1)
    expect(days).toHaveLength(28)
    expect(days[0]).toEqual({ date: '2026-02-01', row: 14, ridden: false })
  })

  it('archives Calculs P4:S44 in values, right after Calculs, from the latest Historique', () => {
    const [copy, formats, values] = archiveRequests(
      1,
      undefined,
      tabs[1],
      77,
      'Historique 11-2026',
      [['', '', 'Nombre jours', 17]],
    ) as [object, object, { updateCells: { rows: { values: object[] }[] } }]
    expect(formats).toMatchObject({
      copyPaste: {
        source: { sheetId: 1, startRowIndex: 3, startColumnIndex: 15 },
        destination: { sheetId: 77, startRowIndex: 0, startColumnIndex: 0 },
        pasteType: 'PASTE_FORMAT',
      },
    })
    expect(copy).toEqual({
      duplicateSheet: {
        sourceSheetId: 2,
        insertSheetIndex: 1,
        newSheetId: 77,
        newSheetName: 'Historique 11-2026',
      },
    })
    expect(values.updateCells.rows).toHaveLength(41)
    expect(values.updateCells.rows[0]!.values).toEqual([
      {},
      {},
      { userEnteredValue: { stringValue: 'Nombre jours' } },
      { userEnteredValue: { numberValue: 17 } },
    ])
  })

  it('updates an Historique already there instead', () => {
    expect(archiveRequests(1, tabs[1], tabs[2], 77, 'Historique 10-2026', [])).toMatchObject([
      { copyPaste: { destination: { sheetId: 2 } } },
      { updateCells: { start: { sheetId: 2, rowIndex: 0, columnIndex: 0 } } },
    ])
  })

  it('leaves the days after the month out of the archive', () => {
    const block = Array.from({ length: 41 }, (_, i) => [i - 9, 'date', 'jour', 'x'])
    const november = monthBlock(block, 2026, 10)
    expect(november[39]).toEqual([30, 'date', 'jour', 'x'])
    expect(november[40]).toEqual([])
    expect(november[0]).toEqual(block[0])
    expect(monthBlock(block, 2026, 11)[40]).toEqual([31, 'date', 'jour', 'x'])
  })

  it('fills the month after the latest Historique, or Calculs’ own without one', () => {
    expect(monthToFill(tabs, { year: 2026, month: 9 })).toEqual({ year: 2026, month: 10 })
    expect(
      monthToFill([{ title: 'Historique 12-2026', sheetId: 9 }], { year: 2026, month: 11 }),
    ).toEqual({ year: 2027, month: 0 })
    expect(monthToFill([{ title: 'Calculs', sheetId: 1 }], { year: 2026, month: 9 })).toEqual({
      year: 2026,
      month: 9,
    })
  })

  it('switches Calculs by its month and year cells', () => {
    expect(switchRequest(1, 2026, 11)).toMatchObject([
      {
        updateCells: {
          start: { rowIndex: 11, columnIndex: 16 },
          rows: [{ values: [{ userEnteredValue: { numberValue: 12 } }] }],
        },
      },
      {
        updateCells: {
          start: { rowIndex: 11, columnIndex: 18 },
          rows: [{ values: [{ userEnteredValue: { numberValue: 2026 } }] }],
        },
      },
    ])
  })
})
