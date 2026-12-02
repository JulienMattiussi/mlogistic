import { useSyncStatus } from './settingsSync'

/** Whether the settings are safe in Drive (settingsSync.ts). */
export function SyncStatusLine() {
  const status = useSyncStatus()
  if (status.state === 'pending') return null
  return status.state === 'saved' ? (
    <p className="text-center text-sm text-muted">Réglages sauvegardés dans ton Google Drive.</p>
  ) : (
    <p role="alert" className="text-center text-sm text-danger">
      Réglages non sauvegardés dans Drive : {status.message}
    </p>
  )
}
