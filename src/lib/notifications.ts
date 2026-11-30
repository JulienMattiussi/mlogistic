import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'

/** When in the month a reminder is due: some days before its last day, at an hour. */
export interface ReminderTime {
  /** 0: the last day. */
  daysBefore: number
  hour: number
}

/** This month's due time (`now`'s month). */
export function dueThisMonth(now: Date, { daysBefore, hour }: ReminderTime): Date {
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  return new Date(now.getFullYear(), now.getMonth(), lastDay - daysBefore, hour)
}

/** Already due: right away (a moment later, for the phone to take it). */
export function rightAway(now: Date): Date {
  return new Date(now.getTime() + 2000)
}

export interface Reminder {
  /** One reminder per id: scheduling it again replaces it. */
  id: number
  at: Date
  title: string
  body: string
}

/**
 * A phone notification at a given time, even with the app closed. It cannot
 * be swiped away: it stays, with the dot on the app icon, until withdrawn.
 * Nothing happens outside the Android app.
 */
export async function remind(reminder: Reminder): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  const { notifications } = await LocalNotifications.getDeliveredNotifications()
  if (notifications.some(({ id }) => id === reminder.id)) return
  if (!(await askNotificationPermission())) return
  await LocalNotifications.schedule({
    notifications: [
      {
        id: reminder.id,
        title: reminder.title,
        body: reminder.body,
        schedule: { at: reminder.at, allowWhileIdle: true },
        ongoing: true,
        autoCancel: false,
      },
    ],
  })
}

/** Cancels the reminder if still to come, removes it if already shown. */
export async function withdraw(id: number): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  await LocalNotifications.cancel({ notifications: [{ id }] })
  await LocalNotifications.removeDeliveredNotificationsById({ ids: [id] })
}

/** Asks once (Android 13+), then answers from what the user chose. */
export async function askNotificationPermission(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false
  const { display } = await LocalNotifications.requestPermissions()
  return display === 'granted'
}
