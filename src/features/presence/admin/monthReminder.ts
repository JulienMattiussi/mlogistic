import { dueThisMonth, rightAway, type ReminderTime } from '@/lib/notifications'
import type { NextMonthPlan } from './nextMonth'

export const MONTH_REMINDER_ID = 1

/** Unless changed in the settings. */
const DEFAULT_TIME: ReminderTime = { daysBefore: 5, hour: 9 }

/**
 * When the next month's tab (in December: the next year's workbook) is still
 * missing: some days before the end of the month (5, at 9, by default; now if
 * that is past, or if even this month's tab is missing). Null once it is there.
 */
export function monthReminder(
  plan: NextMonthPlan,
  now: Date,
  nextYearReady = false,
  time: ReminderTime = DEFAULT_TIME,
) {
  const due = dueThisMonth(now, time)
  const remind = (late: boolean, title: string, body: string) => ({
    id: MONTH_REMINDER_ID,
    /** Already due: the creation is wanted now. */
    late,
    at: late ? rightAway(now) : due,
    title,
    body,
  })
  if (plan.kind === 'newYear') {
    if (nextYearReady || now.getMonth() !== 11) return null
    const next = now.getFullYear() + 1
    return remind(
      due <= now,
      `Classeur ${next} à créer`,
      `Le Sheet de présence ${next} n’existe pas encore : ouvre mLogistic pour le créer.`,
    )
  }
  if (plan.kind !== 'create' || plan.month > now.getMonth() + 1) return null
  return remind(
    plan.month <= now.getMonth() || due <= now,
    `Onglet ${plan.title} à créer`,
    `Le Sheet de présence n’a pas encore son onglet ${plan.title} : ouvre mLogistic pour le créer.`,
  )
}
