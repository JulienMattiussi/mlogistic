import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { mayLeave } from './leaveGuard'

/** Android's back button, handled here so that a screen with unsaved changes can hold it. */
export function handleAndroidBack(): void {
  if (!Capacitor.isNativePlatform()) return
  void App.addListener('backButton', ({ canGoBack }) => {
    if (!mayLeave()) return
    if (canGoBack) window.history.back()
    else void App.exitApp()
  })
}
