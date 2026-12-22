const SHEETS_EPOCH = Date.UTC(1899, 11, 30)
const DAY_MS = 86_400_000

/** A calendar day, 'YYYY-MM-DD', free of time zones. */
export type IsoDate = string

/** A Google Sheets date serial (days since 1899-12-30) as a calendar day. */
export function isoFromSerial(serial: number): IsoDate {
  return new Date(SHEETS_EPOCH + Math.round(serial) * DAY_MS).toISOString().slice(0, 10)
}

/** A calendar day as a Google Sheets date serial. month: 0 for January. */
export function serialOf(year: number, month: number, day: number): number {
  return Math.round((Date.UTC(year, month, day) - SHEETS_EPOCH) / DAY_MS)
}

/** Today on the phone's clock. */
export function localIsoDate(date: Date = new Date()): IsoDate {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function formatDay(iso: IsoDate, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('fr-FR', { ...options, timeZone: 'UTC' }).format(
    new Date(`${iso}T00:00:00Z`),
  )
}

/** Consecutive items of the same week (Monday to Sunday), in their order. */
export function groupByWeek<T extends { date: IsoDate }>(items: T[]): T[][] {
  const weeks: T[][] = []
  let monday: IsoDate | null = null
  for (const item of items) {
    const itemMonday = mondayOf(item.date)
    if (itemMonday !== monday) weeks.push([])
    monday = itemMonday
    weeks[weeks.length - 1]!.push(item)
  }
  return weeks
}

/** 0 for Monday, 6 for Sunday. */
export function weekdayOf(iso: IsoDate): number {
  return (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7
}

export function mondayOf(iso: IsoDate): IsoDate {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() - weekdayOf(iso))
  return date.toISOString().slice(0, 10)
}

export function isWeekend(iso: IsoDate): boolean {
  return weekdayOf(iso) >= 5
}
