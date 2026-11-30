const MONTH_NAMES = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
]

/** month: 0 for January. Capitalized, as tab names are. */
export function monthName(month: number): string {
  return MONTH_NAMES[month]!
}

/** Easter Sunday (Gregorian computus). month: 0 for January. */
export function easter(year: number): { month: number; day: number } {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return { month: month - 1, day }
}

export interface Holiday {
  label: string
  /** Null: listed but worked (Whit Monday, as the team keeps it). month: 0 for January. */
  date: { month: number; day: number } | null
}

/** France's public holidays, in the order and wording of the team's JOURS-FERIES tab. */
export function frenchHolidays(year: number): Holiday[] {
  const sunday = easter(year)
  const fromEaster = (days: number) => {
    const date = new Date(Date.UTC(year, sunday.month, sunday.day + days))
    return { month: date.getUTCMonth(), day: date.getUTCDate() }
  }
  return [
    { label: 'Jour de l’an', date: { month: 0, day: 1 } },
    { label: 'Lundi de Pâques', date: fromEaster(1) },
    { label: 'Fête du travail', date: { month: 4, day: 1 } },
    { label: 'Victoire 1945', date: { month: 4, day: 8 } },
    { label: 'Ascension', date: fromEaster(39) },
    { label: 'Pentecôte', date: null },
    { label: 'Fête nationale', date: { month: 6, day: 14 } },
    { label: 'Assomption', date: { month: 7, day: 15 } },
    { label: 'Toussaint', date: { month: 10, day: 1 } },
    { label: 'Armistice 1918', date: { month: 10, day: 11 } },
    { label: 'Noël', date: { month: 11, day: 25 } },
  ]
}
