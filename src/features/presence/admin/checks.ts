import { serialOf } from '@/lib/dates'
import { columnLetter } from '@/lib/google/values'
import type { ConditionalFormat, GridRange } from '@/lib/google/tabs'
import { FIRST_PERSON_ROW, type PeopleBlock } from '../month'
import { colorRequests, legendFill, type Cell } from './colors'
import { frameRequests } from './nextMonth'

const DAY_COLUMNS = 31
const FIRST_DAY_COLUMN = 1
const SHEETS_EPOCH = Date.UTC(1899, 11, 30)

export interface CheckReport {
  /** What was wrong in the copy and is now fixed in the new tab. */
  repaired: string[]
  /** What the app leaves to a look in Sheets. */
  warnings: string[]
}

export interface CheckInput {
  sheetId: number
  year: number
  /** 0 for January. */
  month: number
  /** The new tab's first three rows (dates, dates, O/F), raw values from A1. */
  header: unknown[][]
  /** JOURS-FERIES dates (serials), null when the tab is missing. */
  holidays: number[] | null
  /** As in the copied month (the new tab's rows before any fix). */
  block: PeopleBlock
  presentRow: number | null
  /** « Présents au bureau » formulas, from column B. */
  presentFormulas: unknown[]
  rules: ConditionalFormat[]
  /** The legend's cell of each code, as in the copied month (`findLegend`). */
  legend: Partial<Record<string, Cell>>
}

const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`

function isWeekend(serial: number): boolean {
  const day = new Date(SHEETS_EPOCH + serial * 86_400_000).getUTCDay()
  return day === 0 || day === 6
}

/** Day columns B to AF: the 1st as a value, then formulas with no argument separator (any locale). */
function dateRows(sheetId: number, first: number): object {
  const formulas = (row: number) =>
    Array.from({ length: DAY_COLUMNS - 1 }, (_, i) => ({
      userEnteredValue: { formulaValue: `=${columnLetter(FIRST_DAY_COLUMN + i)}${row}+1` },
    }))
  return {
    updateCells: {
      start: { sheetId, rowIndex: 0, columnIndex: FIRST_DAY_COLUMN },
      rows: [
        { values: [{ userEnteredValue: { numberValue: first } }, ...formulas(1)] },
        { values: [{ userEnteredValue: { formulaValue: '=B1' } }, ...formulas(2)] },
      ],
      fields: 'userEnteredValue',
    },
  }
}

/** The first « Présents au bureau » count range, e.g. C4:C20, as 1-based rows. */
function countedRows(formulas: unknown[]): [number, number] | null {
  for (const formula of formulas) {
    const match = /\(\s*\$?[A-Z]+\$?(\d+)\s*:\s*\$?[A-Z]+\$?(\d+)/.exec(String(formula ?? ''))
    if (match) return [Number(match[1]), Number(match[2])]
  }
  return null
}

/**
 * Looks over the new tab and plans its fixes, all in one batch: empty rows
 * between people removed, frames around the working days, the date and O/F
 * rows put right, the code colors cleaned. What cannot be fixed safely (the
 * totals' formulas) is only pointed out.
 */
export function planChecks(input: CheckInput): { requests: object[]; report: CheckReport } {
  const { sheetId, header, block, presentRow } = input
  const repaired: string[] = []
  const warnings: string[] = []
  const requests: object[] = []

  const blanks = [...block.blankRows].sort((a, b) => b - a)
  if (blanks.length) {
    requests.push(
      ...blanks.map((row) => ({
        deleteDimension: {
          range: { sheetId, dimension: 'ROWS', startIndex: row, endIndex: row + 1 },
        },
      })),
    )
    repaired.push(
      `${plural(blanks.length, 'ligne vide retirée', 'lignes vides retirées')} entre les personnes.`,
    )
  }
  const end = block.end - blanks.length
  const present = presentRow === null ? null : presentRow - blanks.length

  const first = serialOf(input.year, input.month, 1)
  const serials = Array.from({ length: DAY_COLUMNS }, (_, i) => first + i)
  const holidays = new Set(input.holidays ?? [])
  if (!input.holidays)
    warnings.push('Pas d’onglet JOURS-FERIES : seuls les week-ends sont comptés comme fériés.')
  const workdays = serials.map((serial) => !isWeekend(serial) && !holidays.has(serial))

  const datesWrong = serials.some(
    (serial, i) =>
      header[0]?.[FIRST_DAY_COLUMN + i] !== serial || header[1]?.[FIRST_DAY_COLUMN + i] !== serial,
  )
  if (datesWrong) {
    requests.push(dateRows(sheetId, first))
    repaired.push('Ligne des dates réécrite.')
  }

  const flagsWrong = workdays
    .map((workday, i) => ({ column: FIRST_DAY_COLUMN + i, flag: workday ? 'O' : 'F' }))
    .filter(({ column, flag }) => String(header[2]?.[column] ?? '').toUpperCase() !== flag)
  if (flagsWrong.length) {
    requests.push(
      ...flagsWrong.map(({ column, flag }) => ({
        updateCells: {
          start: { sheetId, rowIndex: 2, columnIndex: column },
          rows: [{ values: [{ userEnteredValue: { stringValue: flag } }] }],
          fields: 'userEnteredValue',
        },
      })),
    )
    repaired.push(`Ligne O/F corrigée sur ${plural(flagsWrong.length, 'jour', 'jours')}.`)
  }

  const rows: [number, number][] = [[FIRST_PERSON_ROW, end]]
  if (present !== null) rows.push([present, present + 1])
  requests.push(...frameRequests(sheetId, workdays, rows))

  const lastPerson = block.people[block.people.length - 1]
  const counted = countedRows(input.presentFormulas)
  if (
    lastPerson &&
    counted &&
    (counted[0] > FIRST_PERSON_ROW + 1 || counted[1] < lastPerson.row + 1)
  ) {
    warnings.push(
      `Les totaux « Présents au bureau » comptent les lignes ${counted[0]} à ${counted[1]}, mais les personnes vont de la ligne ${FIRST_PERSON_ROW + 1} à ${lastPerson.row + 1}.`,
    )
  }

  const blockRange = (endRow: number): GridRange => ({
    sheetId,
    startRowIndex: FIRST_PERSON_ROW,
    endRowIndex: endRow,
    startColumnIndex: FIRST_DAY_COLUMN,
    endColumnIndex: FIRST_DAY_COLUMN + DAY_COLUMNS,
  })
  const colors = colorRequests(sheetId, input.rules, blockRange(block.end), blockRange(end))
  if (colors.length) {
    requests.push(...colors)
    repaired.push('Couleurs des codes remises au propre.')
  }
  requests.push(...legendFill(sheetId, input.legend, block.end - end))

  return { requests, report: { repaired, warnings } }
}
