import { monthName } from '@/lib/calendar'
import { formatDay, isWeekend } from '@/lib/dates'
import { capitalize } from '@/lib/text'
import { formatTotals } from './format'
import type { Recap } from './recap'

/** Light whatever the app's theme: the image is read in Discord, on any background. */
const COLORS = {
  background: '#FFFFFF',
  text: '#0F172A',
  muted: '#64748B',
  line: '#E2E8F0',
  weekend: '#F1F5F9',
  ride: '#B7E1CD',
  onRide: '#14532D',
}
const FONT = 'Roboto, "Noto Sans", "Segoe UI", sans-serif'
const WIDTH = 480
const PADDING = 24
const HEADER = 132
const ROW = 28
const SCALE = 2

/**
 * The closed month as a PNG (base64, no data: prefix): name, month, totals,
 * then one line per day, rides marked. Drawn by the app rather than exported
 * from Sheets, which has no image export of a tab.
 */
export function recapImage(recap: Recap, name: string): string {
  const height = HEADER + recap.days.length * ROW + PADDING
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH * SCALE
  canvas.height = height * SCALE
  const g = canvas.getContext('2d')
  if (!g) throw new Error('Image impossible à dessiner sur cet appareil.')
  g.scale(SCALE, SCALE)
  g.fillStyle = COLORS.background
  g.fillRect(0, 0, WIDTH, height)
  g.textBaseline = 'middle'

  const text = (value: string, x: number, y: number, font: string, color: string) => {
    g.font = `${font} ${FONT}`
    g.fillStyle = color
    g.fillText(value, x, y)
  }
  text('Trajets vélo', PADDING, 30, '14px', COLORS.muted)
  text(`${monthName(recap.month)} ${recap.year}`, PADDING, 58, 'bold 24px', COLORS.text)
  text(name, PADDING, 86, '15px', COLORS.muted)
  text(formatTotals(recap.totals), PADDING, 112, 'bold 16px', COLORS.text)

  recap.days.forEach((day, i) => {
    const top = HEADER + i * ROW
    const middle = top + ROW / 2
    if (isWeekend(day.date)) {
      g.fillStyle = COLORS.weekend
      g.fillRect(PADDING - 8, top, WIDTH - 2 * PADDING + 16, ROW)
    }
    g.fillStyle = COLORS.line
    g.fillRect(PADDING - 8, top, WIDTH - 2 * PADDING + 16, 1)
    const color = isWeekend(day.date) ? COLORS.muted : COLORS.text
    text(capitalize(formatDay(day.date, { weekday: 'long' })), PADDING, middle, '14px', color)
    g.textAlign = 'right'
    text(formatDay(day.date, { day: 'numeric' }), PADDING + 110, middle, '14px', color)
    g.textAlign = 'left'
    if (day.ridden) {
      const pill = { width: 64, height: 20 }
      const x = WIDTH - PADDING - pill.width
      g.fillStyle = COLORS.ride
      g.beginPath()
      g.roundRect(x, middle - pill.height / 2, pill.width, pill.height, pill.height / 2)
      g.fill()
      g.textAlign = 'center'
      text('à vélo', x + pill.width / 2, middle + 1, 'bold 12px', COLORS.onRide)
      g.textAlign = 'left'
    }
  })
  return canvas.toDataURL('image/png').replace(/^data:image\/png;base64,/, '')
}
