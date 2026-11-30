import { App } from '@capacitor/app'
import { Capacitor, registerPlugin } from '@capacitor/core'

interface OfficeWatchPlugin {
  configure(options: { officeIps: string[]; enabled: boolean }): Promise<void>
  seenToday(): Promise<{ morning: boolean; afternoon: boolean }>
  setToday(options: { morning: string | null; afternoon: string | null }): Promise<void>
}

/** Native side: android/app/src/main/java/.../office/ (a WorkManager job and its notification). */
const OfficeWatch = registerPlugin<OfficeWatchPlugin>('OfficeWatch')

/**
 * The background check of the office network, on weekdays from 8 to 19: the
 * office IPs handed to Android (the WebView's storage is out of its reach),
 * the job started or stopped. Nothing outside the Android app.
 */
export async function configureOfficeWatch(officeIps: string[], enabled: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  await OfficeWatch.configure({ officeIps, enabled })
}

/** Where the background check found the office network today: this morning, this afternoon. */
export async function officeSeenToday(): Promise<{ morning: boolean; afternoon: boolean }> {
  if (!Capacitor.isNativePlatform()) return { morning: false, afternoon: false }
  const { morning, afternoon } = await OfficeWatch.seenToday()
  return { morning, afternoon }
}

/**
 * Today's presence, half by half (codes; `?` for what it cannot read): the
 * background check suggests from it, and withdraws a notification it settles.
 */
export async function tellWatchToday(today: {
  morning: string | null
  afternoon: string | null
}): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  await OfficeWatch.setToday(today)
}

/** Opened from the notification's button (OfficeWorker.java): the suggestion is wanted at once. */
const ACCEPT_URL = 'mlogistic://office/accept'

/**
 * Calls back when the app was opened, or brought back, by the notification's
 * button. Returns the way to stop listening.
 */
export function onAcceptRequest(callback: () => void): () => void {
  if (!Capacitor.isNativePlatform()) return () => undefined
  void App.getLaunchUrl().then((launch) => {
    if (launch?.url === ACCEPT_URL) callback()
  })
  const handle = App.addListener('appUrlOpen', ({ url }) => {
    if (url === ACCEPT_URL) callback()
  })
  return () => void handle.then((listener) => listener.remove())
}
