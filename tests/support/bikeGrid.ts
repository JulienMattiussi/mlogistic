/** A Calculs tab of the bike workbook as the Sheets API returns it (raw values, A1:S44). */
const SHEETS_EPOCH = Date.UTC(1899, 11, 30)

/** The same tab once its formulas are lost: US dates read as French ones, totals frozen. */
export function frozenBikeGrid(year: number, month: number, ridden: number[], total: number) {
  const grid = bikeGrid(year, month, ridden)
  for (let day = 1; day <= 31; day++) {
    const row = grid[12 + day]!
    row[16] =
      day <= 12
        ? Math.round((Date.UTC(year, day - 1, month) - SHEETS_EPOCH) / 86_400_000)
        : `${month}/${day}/${String(year).slice(2)}`
    row[17] = `jour ${day}`
  }
  grid[3]![18] = total
  return grid
}

export function bikeGrid(year: number, month: number, ridden: number[]): unknown[][] {
  const grid: unknown[][] = Array.from({ length: 44 }, () => [])
  const first = Math.round((Date.UTC(year, month - 1, 1) - SHEETS_EPOCH) / 86_400_000)
  const set = (row: number, col: number, value: unknown) => (grid[row - 1]![col] = value)
  const kmPerDay = 4.6
  set(4, 1, 'Km aller')
  set(4, 2, 2.3)
  set(5, 2, 2.3)
  set(4, 6, kmPerDay)
  set(8, 2, 0.25)
  set(12, 15, 'Planning du mois')
  set(12, 16, month)
  set(12, 18, year)
  for (let i = 0; i < 31; i++) {
    set(14 + i, 15, i + 1)
    set(14 + i, 16, first + i)
    set(14 + i, 17, first + i)
    if (ridden.includes(i + 1)) set(14 + i, 18, 'x')
  }
  const days = ridden.length
  set(4, 18, days)
  set(6, 18, Math.round(days * kmPerDay * 100) / 100)
  set(8, 18, Math.round(days * kmPerDay * 0.25 * 100) / 100)
  return grid
}
