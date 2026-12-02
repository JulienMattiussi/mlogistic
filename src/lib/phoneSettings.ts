import { App } from '@capacitor/app'
import { Capacitor, registerPlugin } from '@capacitor/core'

/** What the phone allows the background office check. */
export interface PhoneStatus {
  notifications: boolean
  /** Exempt from Android's battery optimisation: the check is not held back. */
  batteryExempt: boolean
  /** Background activity restricted by the user (Android 9+). */
  backgroundRestricted: boolean
  /** Xiaomi adds restrictions of its own, out of the app's sight. */
  xiaomi: boolean
}

interface PhoneSettingsPlugin {
  status(): Promise<PhoneStatus>
  openBatteryExemption(): Promise<void>
  openNotificationSettings(): Promise<void>
  openAppSettings(): Promise<void>
}

/** Native side: android/app/src/main/java/.../PhoneSettingsPlugin.java. */
const PhoneSettings = registerPlugin<PhoneSettingsPlugin>('PhoneSettings')

/** Null outside the Android app: nothing to check in a browser. */
export async function phoneStatus(): Promise<PhoneStatus | null> {
  if (!Capacitor.isNativePlatform()) return null
  return PhoneSettings.status()
}

export const openBatteryExemption = () => PhoneSettings.openBatteryExemption()
export const openNotificationSettings = () => PhoneSettings.openNotificationSettings()
export const openAppSettings = () => PhoneSettings.openAppSettings()

/** Calls back each time the app comes back to the front (from a settings screen, say). */
export function onAppResumed(callback: () => void): () => void {
  if (!Capacitor.isNativePlatform()) return () => undefined
  const handle = App.addListener('appStateChange', ({ isActive }) => {
    if (isActive) callback()
  })
  return () => void handle.then((listener) => listener.remove())
}
