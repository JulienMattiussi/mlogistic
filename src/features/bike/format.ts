import type { Totals } from './calculs'

const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

/** « 17 jours » */
export function formatDays(days: number): string {
  return `${days} ${days > 1 ? 'jours' : 'jour'}`
}

/** « 17 jours · 78,2 km · 19,55 € » */
export function formatTotals({ days, km, euros: amount }: Totals): string {
  return `${formatDays(days)} · ${number.format(km)} km · ${euros.format(amount)}`
}

/** Plain figures, no thousands space: the claim line is copied as is. */
const plainKm = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2, useGrouping: false })
const plainEuros = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
})

/**
 * « Julien MATTIUSSI: 78,2km soit 19,55euros »: the line the person who pays
 * the allowance copies, in the team's usual form (last name in capitals).
 */
export function formatClaim(name: string, { km, euros: amount }: Totals): string {
  const [first = '', ...rest] = name.trim().split(/\s+/)
  const who = [first, ...rest.map((part) => part.toLocaleUpperCase('fr-FR'))].join(' ')
  return `${who}: ${plainKm.format(km)}km soit ${plainEuros.format(amount)}euros`
}
