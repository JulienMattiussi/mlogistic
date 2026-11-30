import type { Totals } from './calculs'

const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

/** « 17 jours · 78,2 km · 19,55 € » */
export function formatTotals({ days, km, euros: amount }: Totals): string {
  return `${days} ${days > 1 ? 'jours' : 'jour'} · ${number.format(km)} km · ${euros.format(amount)}`
}
