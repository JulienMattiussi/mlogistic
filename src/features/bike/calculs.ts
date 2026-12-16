import { monthName } from '@/lib/calendar'
import { formatDay, isoFromSerial, serialOf, type IsoDate } from '@/lib/dates'
import { SetupError } from '@/lib/errors'

/** The Calculs tab: reading it, writing rides, switching months. */

/** Cells of the Calculs tab, 0-based (see docs/sheets.md). */
const KM_PER_DAY = { row: 3, col: 6 } // G4
const RATE = { row: 7, col: 2 } // C8
const DAYS = { row: 3, col: 18 } // S4
const KM = { row: 5, col: 18 } // S6
const EUROS = { row: 7, col: 18 } // S8
const MONTH = { row: 11, col: 16 } // Q12
const MONTH_LABEL = { row: 11, col: 17 } // R12
const YEAR = { row: 11, col: 18 } // S12
export const FIRST_DAY_ROW = 13 // row 14
const LAST_DAY_ROW = 43 // row 44
const DAY_COL = 15 // P
const DATE_COL = 16 // Q
const LABEL_COL = 17 // R
const RIDE_COL = 18 // S

interface BikeDay {
  date: IsoDate
  /** 1-based row of the Calculs tab. */
  row: number
  ridden: boolean
}

export interface Totals {
  days: number
  km: number
  euros: number
}

export interface BikeMonth {
  year: number
  /** 0 for January. */
  month: number
  /** The month's own days only: the rows go on to 31. */
  days: BikeDay[]
  kmPerDay: number
  /** Euros per km. */
  rate: number
  /** As the sheet works them out. */
  totals: Totals
}

const numberAt = (grid: unknown[][], { row, col }: { row: number; col: number }) => {
  const value = grid[row]?.[col]
  return typeof value === 'number' ? value : NaN
}

/**
 * grid: the Calculs tab read from A1 (to S44), raw values. Day n is on row
 * 13 + n, whatever the dates of column Q say: a copy of the sheet without its
 * formulas may hold wrong ones (12/1/26 read as January 12th).
 */
export function readBikeMonth(grid: unknown[][]): BikeMonth {
  const month = numberAt(grid, MONTH) - 1
  const year = numberAt(grid, YEAR)
  const daysInPlace = grid.slice(FIRST_DAY_ROW, LAST_DAY_ROW + 1).every((row, i) => {
    const day = row[DAY_COL]
    return typeof day !== 'number' || day === i + 1
  })
  if (!(month >= 0 && month < 12) || !Number.isInteger(year) || !daysInPlace) {
    throw new SetupError(
      'Ce n’est pas l’onglet Calculs attendu : vérifie le Sheet vélo dans les réglages.',
    )
  }
  return {
    year,
    month,
    days: monthDays(year, month).map((day) => ({
      ...day,
      ridden: String(grid[day.row - 1]?.[RIDE_COL] ?? '').trim() !== '',
    })),
    kmPerDay: numberAt(grid, KM_PER_DAY),
    rate: numberAt(grid, RATE),
    totals: { days: numberAt(grid, DAYS), km: numberAt(grid, KM), euros: numberAt(grid, EUROS) },
  }
}

/** The totals for some ridden days, as the sheet's formulas would give them. */
export function totalsFor(days: number, month: Pick<BikeMonth, 'kmPerDay' | 'rate'>): Totals {
  const km = Math.round(days * month.kmPerDay * 100) / 100
  return { days, km, euros: Math.round(km * month.rate * 100) / 100 }
}

/**
 * Writes the S14:S44 column: an x on each ridden day, every other cell truly
 * emptied (row 44 included). Not an empty string: the sheet's COUNTA would
 * count it as a filled cell.
 */
export function rideRequest(
  sheetId: number,
  month: Pick<BikeMonth, 'days'>,
  ridden: Set<IsoDate>,
): object {
  const byRow = new Map(month.days.map((day) => [day.row, day.date]))
  return {
    updateCells: {
      start: { sheetId, rowIndex: FIRST_DAY_ROW, columnIndex: RIDE_COL },
      rows: Array.from({ length: LAST_DAY_ROW - FIRST_DAY_ROW + 1 }, (_, i) => {
        const date = byRow.get(FIRST_DAY_ROW + i + 1)
        return {
          values: [date && ridden.has(date) ? { userEnteredValue: { stringValue: 'x' } } : {}],
        }
      }),
      fields: 'userEnteredValue',
    },
  }
}

/** The days a month takes in Calculs once switched to it (day n on row 13 + n). */
export function monthDays(year: number, month: number): BikeDay[] {
  const count = new Date(year, month + 1, 0).getDate()
  return Array.from({ length: count }, (_, i) => ({
    date: `${year}-${String(month + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`,
    row: FIRST_DAY_ROW + i + 1,
    ridden: false,
  }))
}

/** month: 0 for January. */
export function nextMonth({ year, month }: { year: number; month: number }) {
  return month === 11 ? { year: year + 1, month: 0 } : { year, month: month + 1 }
}

/** Calculs on another month: its dates and labels follow by formula. month: 0 for January. */
export function switchRequest(calculsId: number, year: number, month: number): object[] {
  const at = (cell: { row: number; col: number }, value: number) => ({
    updateCells: {
      start: { sheetId: calculsId, rowIndex: cell.row, columnIndex: cell.col },
      rows: [{ values: [{ userEnteredValue: { numberValue: value } }] }],
      fields: 'userEnteredValue',
    },
  })
  return [at(MONTH, month + 1), at(YEAR, year)]
}

/**
 * What the sheet's formulas work out (totals, dates, labels), written by the
 * app in the cells that lost theirs: some copies of the sheet hold values
 * only. Nothing for a sheet with its formulas. month: 0 for January.
 *
 * formulas: the Calculs tab read from A1 (to S44), as typed.
 */
export function computedRequests(
  sheetId: number,
  formulas: unknown[][],
  { year, month }: { year: number; month: number },
  totals: Totals,
): object[] {
  const write = (row: number, col: number, value: number | string, format?: object) => {
    if (String(formulas[row]?.[col] ?? '').startsWith('=')) return []
    return [
      {
        updateCells: {
          start: { sheetId, rowIndex: row, columnIndex: col },
          rows: [
            {
              values: [
                {
                  userEnteredValue:
                    typeof value === 'number' ? { numberValue: value } : { stringValue: value },
                  ...(format && { userEnteredFormat: format }),
                },
              ],
            },
          ],
          fields: format ? 'userEnteredValue,userEnteredFormat.numberFormat' : 'userEnteredValue',
        },
      },
    ]
  }
  const dateFormat = { numberFormat: { type: 'DATE', pattern: 'dd/mm/yyyy' } }
  return [
    ...write(DAYS.row, DAYS.col, totals.days),
    ...write(KM.row, KM.col, totals.km),
    ...write(EUROS.row, EUROS.col, totals.euros),
    ...write(MONTH_LABEL.row, MONTH_LABEL.col, monthName(month).toLowerCase()),
    // All 31 rows, as the formulas do: a shorter month goes on with the next one's 1st.
    ...Array.from({ length: LAST_DAY_ROW - FIRST_DAY_ROW + 1 }, (_, i) => {
      const serial = serialOf(year, month, i + 1)
      const label = formatDay(isoFromSerial(serial), { weekday: 'long', day: 'numeric' })
      return [
        ...write(FIRST_DAY_ROW + i, DATE_COL, serial, dateFormat),
        ...write(FIRST_DAY_ROW + i, LABEL_COL, label),
      ]
    }).flat(),
  ]
}
