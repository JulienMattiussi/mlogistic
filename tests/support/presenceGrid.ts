/** A November 2026 tab as the Sheets API returns it (raw values, from A1). */
const NOVEMBER_1ST = 46327

const WEEKEND_OR_HOLIDAY = new Set([1, 7, 8, 11, 14, 15, 21, 22, 28, 29])

export function novemberGrid(people: Record<string, Record<number, string>>): unknown[][] {
  const days = Array.from({ length: 30 }, (_, i) => i + 1)
  const dates = ['T', ...days.map((day) => NOVEMBER_1ST + day - 1)]
  const workdays = ['OUVRÉ/FÉRIÉ', ...days.map((day) => (WEEKEND_OR_HOLIDAY.has(day) ? 'F' : 'O'))]
  const rows = Object.entries(people).map(([name, codes]) => [
    name,
    ...days.map((day) => codes[day] ?? ''),
  ])
  return [dates, dates, workdays, ...rows, [], ['Présents au bureau']]
}
