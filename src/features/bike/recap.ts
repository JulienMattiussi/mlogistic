import { DEFAULT_RECAP_MESSAGE } from '@/features/settings'
import { monthName } from '@/lib/calendar'
import { isoFromSerial, type IsoDate } from '@/lib/dates'
import type { Totals } from './calculs'
import { formatClaim, formatDays } from './format'

/** A closed month as its Historique holds it: what the Discord recap shows. */
export interface Recap {
  year: number
  /** 0 for January. */
  month: number
  days: { date: IsoDate; ridden: boolean }[]
  totals: Totals
}

/** Rows of an Historique (A1:D41, Calculs P4:S44 in values; see docs/sheets.md), 0-based. */
const TOTAL_ROWS = { days: 0, km: 2, euros: 4 } // D1, D3, D5
const TOTAL_COL = 3 // D
const FIRST_DAY = 10 // row 11, Calculs' row 14
const DATE_COL = 1 // B
const RIDE_COL = 3 // D

const numberAt = (block: unknown[][], row: number) => {
  const value = block[row]?.[TOTAL_COL]
  return typeof value === 'number' ? value : 0
}

/** block: the Historique read from A1 (to D41), raw values. Old months mark rides with 1. */
export function recapOf(block: unknown[][], year: number, month: number): Recap {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`
  const days = block.slice(FIRST_DAY).flatMap((row) => {
    const serial = row?.[DATE_COL]
    if (typeof serial !== 'number') return []
    const date = isoFromSerial(serial)
    if (!date.startsWith(prefix)) return []
    const mark = row[RIDE_COL]
    return [{ date, ridden: mark !== undefined && mark !== null && String(mark).trim() !== '' }]
  })
  return {
    year,
    month,
    days,
    totals: {
      days: numberAt(block, TOTAL_ROWS.days),
      km: numberAt(block, TOTAL_ROWS.km),
      euros: numberAt(block, TOTAL_ROWS.euros),
    },
  }
}

/** « Trajets vélo d’octobre 2026 », « Trajets vélo de novembre 2026 »: the summary's first line. */
export function recapTitle(year: number, month: number): string {
  const name = monthName(month).toLowerCase()
  return `Trajets vélo ${/^[aeiou]/.test(name) ? 'd’' : 'de '}${name} ${year}`
}

/**
 * The recap's heading: which month (bold), whose and how many days (small,
 * grey: the message comes from them anyway), then the claim line as code, to
 * copy as is. Discord markdown: `**`, `-#`, and three backquotes.
 */
function recapSummary(recap: Pick<Recap, 'year' | 'month' | 'totals'>, name: string): string {
  return [
    `**${recapTitle(recap.year, recap.month)}**`,
    `-# ${name} (${formatDays(recap.totals.days)})`,
    `\`\`\`${formatClaim(name, recap.totals)}\`\`\``,
  ].join('\n')
}

/** The user's message (the default one when empty), the summary always under it. */
export function recapText(message: string, recap: Recap, name: string): string {
  return `${message.trim() || DEFAULT_RECAP_MESSAGE}\n\n${recapSummary(recap, name)}`
}
