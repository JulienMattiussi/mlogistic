import { useEffect } from 'react'
import { useSettings } from '@/features/settings'
import { askNotificationPermission } from '@/lib/notifications'
import { configureOfficeWatch, onAcceptRequest } from '@/lib/officeWatch'
import { navigate } from '@/lib/useHashPath'
import { paths } from '@/paths'
import { requestAccept } from './acceptRequest'

/**
 * Keeps Android's background check in step with the settings, from the app's
 * start, and takes its notification's button to the home screen.
 */
export function useOfficeWatchSync(): void {
  const { officeIps, officeDetection } = useSettings()
  useEffect(
    () =>
      onAcceptRequest((request) => {
        requestAccept(request)
        navigate(paths.home)
      }),
    [],
  )
  useEffect(() => {
    const enabled = officeDetection && officeIps.length > 0
    void (async () => {
      if (enabled) await askNotificationPermission()
      await configureOfficeWatch(officeIps, enabled)
    })().catch(() => undefined)
  }, [officeIps, officeDetection])
}
