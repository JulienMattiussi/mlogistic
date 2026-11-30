import { describe, expect, it } from 'vitest'
import {
  frameRequests,
  nextMonthRequests,
  planNextMonth,
} from '@/features/presence/admin/nextMonth'

const tabs = (...titles: string[]) => titles.map((title, index) => ({ title, sheetId: 10 + index }))

describe('planNextMonth', () => {
  it('copies the latest month into the next one', () => {
    expect(planNextMonth(tabs('Novembre', 'Octobre', 'JOURS-FERIES'))).toEqual({
      kind: 'create',
      source: { title: 'Novembre', sheetId: 10 },
      month: 11,
      title: 'Décembre',
    })
  })

  it('names August as the team does, without its accent', () => {
    expect(planNextMonth(tabs('Juillet', 'Juin'))).toMatchObject({ month: 7, title: 'Aout' })
    expect(planNextMonth(tabs('Aout', 'Juillet'))).toMatchObject({ title: 'Septembre' })
  })

  it('stops at December, and on a workbook without months', () => {
    expect(planNextMonth(tabs('Décembre', 'Novembre'))).toEqual({ kind: 'newYear' })
    expect(planNextMonth(tabs('JOURS-FERIES'))).toEqual({ kind: 'empty' })
  })
})

describe('nextMonthRequests', () => {
  it('copies first, sets the 1st of the month as a date value, and empties everyone’s days only', () => {
    const plan = planNextMonth(tabs('Novembre'))
    if (plan.kind !== 'create') throw new Error('expected a plan')

    const [duplicate, firstDay, clear] = nextMonthRequests(plan, 2026, 777, 20)

    expect(duplicate).toEqual({
      duplicateSheet: {
        sourceSheetId: 10,
        insertSheetIndex: 0,
        newSheetId: 777,
        newSheetName: 'Décembre',
      },
    })
    expect(firstDay).toMatchObject({
      updateCells: {
        start: { sheetId: 777, rowIndex: 0, columnIndex: 1 },
        rows: [{ values: [{ userEnteredValue: { numberValue: 46357 } }] }],
      },
    })
    expect(clear).toEqual({
      updateCells: {
        range: {
          sheetId: 777,
          startRowIndex: 3,
          endRowIndex: 20,
          startColumnIndex: 1,
          endColumnIndex: 32,
        },
        fields: 'userEnteredValue',
      },
    })
  })
})

describe('frameRequests', () => {
  const thin = { style: 'SOLID', colorStyle: { rgbColor: { red: 0, green: 0, blue: 0 } } }
  const none = { style: 'NONE' }

  it('clears the days off, then frames the working days, row block by row block', () => {
    const requests = frameRequests(7, [false, true, true, false], [[3, 20]])

    expect(requests).toEqual([
      {
        updateBorders: {
          range: {
            sheetId: 7,
            startRowIndex: 3,
            endRowIndex: 20,
            startColumnIndex: 1,
            endColumnIndex: 2,
          },
          bottom: none,
          innerHorizontal: none,
          innerVertical: none,
          right: none,
        },
      },
      {
        updateBorders: {
          range: {
            sheetId: 7,
            startRowIndex: 3,
            endRowIndex: 20,
            startColumnIndex: 4,
            endColumnIndex: 5,
          },
          bottom: none,
          innerHorizontal: none,
          innerVertical: none,
          left: none,
        },
      },
      {
        updateBorders: {
          range: {
            sheetId: 7,
            startRowIndex: 3,
            endRowIndex: 20,
            startColumnIndex: 2,
            endColumnIndex: 4,
          },
          top: thin,
          bottom: thin,
          left: thin,
          right: thin,
          innerHorizontal: thin,
          innerVertical: thin,
        },
      },
    ])
  })

  it('does the same for each block of rows', () => {
    expect(
      frameRequests(
        7,
        [true],
        [
          [3, 20],
          [21, 22],
        ],
      ),
    ).toHaveLength(2)
  })
})

describe('day columns', () => {
  const columns = (month: number, title: string) => {
    const plan = { kind: 'create' as const, source: { title: 'X', sheetId: 1 }, month, title }
    return nextMonthRequests(plan, 2027, 5, 10).slice(3) as {
      updateDimensionProperties: {
        range: { startIndex: number; endIndex: number }
        properties: { hiddenByUser: boolean }
      }
    }[]
  }

  it('shows the 31 day columns of a long month, hiding none', () => {
    expect(
      columns(11, 'Décembre').map(({ updateDimensionProperties: u }) => [
        u.range.startIndex,
        u.range.endIndex,
        u.properties.hiddenByUser,
      ]),
    ).toEqual([[1, 32, false]])
  })

  it('hides the columns past the 28th of February', () => {
    expect(
      columns(1, 'Février').map(({ updateDimensionProperties: u }) => [
        u.range.startIndex,
        u.range.endIndex,
        u.properties.hiddenByUser,
      ]),
    ).toEqual([
      [1, 29, false],
      [29, 32, true],
    ])
  })
})
