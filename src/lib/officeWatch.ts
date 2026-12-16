import { App } from '@capacitor/app'
import { Capacitor, registerPlugin } from '@capacitor/core'

/** A day's presence, half by half (codes; `?` for what cannot be read; null: unset). */
export interface WatchDay {
  date: string
  morning: string | null
  afternoon: string | null
}

interface OfficeWatchPlugin {
  configure(options: { officeIps: string[]; enabled: boolean }): Promise<void>
  seenToday(): Promise<{ morning: boolean; afternoon: boolean }>
  setDays(options: { days: WatchDay[] }): Promise<void>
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
 * The month's presence as read: the background check suggests from the day's,
 * even on a day the app is not opened (a month filled in advance), and
 * withdraws a notification it settles.
 */
export async function tellWatchDays(days: WatchDay[]): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  await OfficeWatch.setDays({ days })
}

/** Opened from the notification's button (OfficeWorker.java). */
const ACCEPT_URL = 'mlogistic://office/accept'

/**
 * What the notification proposed, as cells read (`P`, `T/P`; empty: nothing
 * set): for `date`, from `from` to `to`. The app writes it as is: by the time
 * the button is tapped, the suggestion may have changed (the morning over).
 */
export interface AcceptRequest {
  date: string
  from: string
  to: string
}

export function parseAcceptUrl(url: string): AcceptRequest | null {
  if (!url.startsWith(ACCEPT_URL)) return null
  const params = new URL(url).searchParams
  const date = params.get('date')
  const to = params.get('to')
  if (!date || !to) return null
  return { date, from: params.get('from') ?? '', to }
}

/**
 * Calls back when the app was opened, or brought back, by the notification's
 * button. Returns the way to stop listening.
 */
export function onAcceptRequest(callback: (request: AcceptRequest) => void): () => void {
  if (!Capacitor.isNativePlatform()) return () => undefined
  const take = (url: string | undefined) => {
    const request = url ? parseAcceptUrl(url) : null
    if (request) callback(request)
  }
  void App.getLaunchUrl().then((launch) => take(launch?.url))
  const handle = App.addListener('appUrlOpen', ({ url }) => take(url))
  return () => void handle.then((listener) => listener.remove())
}
