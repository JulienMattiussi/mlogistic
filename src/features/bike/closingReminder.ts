import { monthName } from '@/lib/calendar'
import { dueThisMonth, rightAway, type Reminder, type ReminderTime } from '@/lib/notifications'

export const CLOSING_REMINDER_ID = 2

/**
 * While the month to fill is not closed: at the chosen time of its own month,
 * right away when that is past or when an earlier month is still open. Null
 * once the month is closed (even early).
 */
export function closingReminder(
  target: { year: number; month: number },
  now: Date,
  time: ReminderTime,
): Reminder | null {
  const shown = target.year * 12 + target.month
  const current = now.getFullYear() * 12 + now.getMonth()
  if (shown > current) return null
  const due = dueThisMonth(now, time)
  const name = monthName(target.month)
  return {
    id: CLOSING_REMINDER_ID,
    at: shown < current || due <= now ? rightAway(now) : due,
    title: `${name} à clôturer`,
    body: `Tes trajets vélo de ${name.toLowerCase()} attendent : ouvre mLogistic pour clôturer et envoyer le récap.`,
  }
}
