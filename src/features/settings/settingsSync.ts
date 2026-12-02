import { useEffect, useSyncExternalStore } from 'react'
import { useAuth } from '@/features/auth'
import { readAppFile, writeAppFile } from '@/lib/google/appData'
import { GoogleApiError } from '@/lib/google/client'
import { loadSavedAt, loadSettings, settingsFrom, type Settings } from './settings'
import { replaceSettings, useSettings } from './useSettings'

const FILE = 'settings.json'

interface Remote {
  savedAt: number
  settings: Settings
}

/** Which copy wins: the newer; Drive's when the phone has none, the phone's when Drive has none. */
export function syncAction(local: number | null, remote: number | null): 'pull' | 'push' | 'none' {
  if (remote === null) return local === null ? 'none' : 'push'
  if (local === null || remote > local) return 'pull'
  return local > remote ? 'push' : 'none'
}

export type SyncStatus =
  { state: 'pending' } | { state: 'saved' } | { state: 'failed'; message: string }

let status: SyncStatus = { state: 'pending' }
const listeners = new Set<() => void>()

function setStatus(value: SyncStatus) {
  status = value
  listeners.forEach((notify) => notify())
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange)
      return () => listeners.delete(onChange)
    },
    () => status,
  )
}

/** The phone's settings and Drive's brought level, the newer winning. */
async function sync(token: string): Promise<void> {
  const remote = await readAppFile<Partial<Remote>>(token, FILE)
  const remoteAt = typeof remote?.savedAt === 'number' ? remote.savedAt : null
  const localAt = loadSavedAt()
  const action = syncAction(localAt, remoteAt)
  if (action === 'pull') replaceSettings(settingsFrom(remote!.settings), remoteAt!)
  if (action === 'push') {
    await writeAppFile(token, FILE, { savedAt: localAt, settings: loadSettings() })
  }
}

function failure(error: unknown): string {
  // The session predates the drive.appdata scope: only a new sign-in grants it.
  if (error instanceof GoogleApiError && error.status === 403) {
    return 'Reconnecte-toi pour sauvegarder tes réglages dans Google Drive.'
  }
  return error instanceof Error ? error.message : String(error)
}

/** One run at a time: a save while a sync is under way waits for it. */
let running: Promise<void> = Promise.resolve()

/**
 * Keeps the settings in Drive's hidden folder of the app, so a reinstall or
 * another device (the web version) finds them: checked on sign-in and after
 * each save. Not on coming back to the app: Google's own screens on Android
 * (sign-in, account choice) send it to the background and back, and a
 * launch is a frequent enough check.
 */
export function useSettingsSync(): void {
  const { state, getToken } = useAuth()
  const signedIn = state.status === 'signedIn'
  const settings = useSettings()

  useEffect(() => {
    if (!signedIn) return
    running = running.then(async () => {
      try {
        await sync(await getToken())
        setStatus({ state: 'saved' })
      } catch (error) {
        setStatus({ state: 'failed', message: failure(error) })
      }
    })
    // settings: a save is pushed (a pull changes them too: the next run finds both level).
  }, [signedIn, getToken, settings])
}
