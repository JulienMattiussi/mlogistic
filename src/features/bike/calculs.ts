import { isoFromSerial, type IsoDate } from '@/lib/dates'
import { SetupError } from '@/lib/errors'

/** The Calculs tab: reading it, writing rides, switching months. */

/** Cells of the Calculs tab, 0-based (see docs/sheets.md). */
const KM_PER_DAY = { row: 3, col: 6 } // G4
const RATE = { row: 7, col: 2 } // C8
const DAYS = { row: 3, col: 18 } // S4
const KM = { row: 5, col: 18 } // S6
const EUROS = { row: 7, col: 18 } // S8
const MONTH = { row: 11, col: 16 } // Q12
const YEAR = { row: 11, col: 18 } // S12
export const FIRST_DAY_ROW = 13 // row 14
const LAST_DAY_ROW = 43 // row 44
const DATE_COL = 16 // Q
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
  /** The month's own days only: row 44 may hold the next month's 1st. */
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

/** grid: the Calculs tab read from A1 (to S44), raw values. */
export function readBikeMonth(grid: unknown[][]): BikeMonth {
  const month = numberAt(grid, MONTH) - 1
  const year = numberAt(grid, YEAR)
  if (!(month >= 0 && month < 12) || !Number.isInteger(year)) {
    throw new SetupError(
      'Ce n’est pas l’onglet Calculs attendu : vérifie le Sheet vélo dans les réglages.',
    )
  }
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`
  const days: BikeDay[] = []
  for (let row = FIRST_DAY_ROW; row <= LAST_DAY_ROW; row++) {
    const serial = grid[row]?.[DATE_COL]
    if (typeof serial !== 'number') continue
    const date = isoFromSerial(serial)
    if (!date.startsWith(prefix)) continue
    days.push({ date, row: row + 1, ridden: String(grid[row]?.[RIDE_COL] ?? '').trim() !== '' })
  }
  return {
    year,
    month,
    days,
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
