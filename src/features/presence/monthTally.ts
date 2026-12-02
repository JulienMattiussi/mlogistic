import type { DayValue } from './codes'

/** What the month's recap to validate will say, so far. */
export interface MonthTally {
  /** Days off (A), a half day counting for 0.5. */
  leave: number
  /** Working days of the month still empty, past or to come. */
  toFill: number
}

export function monthTally(days: { workday: boolean; value: DayValue }[]): MonthTally {
  let leave = 0
  let toFill = 0
  for (const { workday, value } of days) {
    if (!workday) continue
    if (value.kind === 'empty') toFill += 1
    else if (value.kind === 'full' && value.code === 'A') leave += 1
    else if (value.kind === 'half') {
      leave += (value.morning === 'A' ? 0.5 : 0) + (value.afternoon === 'A' ? 0.5 : 0)
    }
  }
  return { leave, toFill }
}

const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })
const days = (count: number) => `${number.format(count)} ${count >= 2 ? 'jours' : 'jour'}`

/** « 2,5 jours de congés · 4 jours à saisir » */
export function formatTally({ leave, toFill }: MonthTally): string {
  const off = leave ? `${days(leave)} de congés` : 'aucun congé'
  const left = toFill ? `${days(toFill)} à saisir` : 'tout est saisi'
  return `${off} · ${left}`
}
