import { Capacitor } from '@capacitor/core'
import { useSettings } from '@/features/settings'
import { officeSeenToday } from '@/lib/officeWatch'
import { fetchPublicIp, isOfficeIp } from '@/lib/publicIp'
import { useAsync } from '@/lib/useAsync'

/** From this hour on, the office is the afternoon's (same as OfficeWorker.java). */
export const AFTERNOON_HOUR = 13

export interface OfficeSightings {
  /** The phone seen on the office network, this morning and this afternoon. */
  seen: { morning: boolean; afternoon: boolean }
  /** The background check runs: not being seen means something. */
  watching: boolean
}

/**
 * Today's sightings of the office network: the background check's, plus the
 * phone's network now. Null when unknown (no office IP set).
 */
export function useOfficeSightings(): OfficeSightings | null {
  const { officeIps, officeDetection } = useSettings()
  const { state } = useAsync(`office|${officeIps.join(',')}`, async () => {
    if (officeIps.length === 0) return null
    const seen = await officeSeenToday()
    const here = await fetchPublicIp()
      .then((ip) => isOfficeIp(ip, officeIps))
      .catch(() => false)
    if (here) seen[new Date().getHours() < AFTERNOON_HOUR ? 'morning' : 'afternoon'] = true
    return { seen, watching: Capacitor.isNativePlatform() && officeDetection }
  })
  return state.status === 'ready' ? state.data : null
}
