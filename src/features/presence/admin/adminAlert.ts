import { useEffect, useSyncExternalStore } from 'react'

let late = false
const listeners = new Set<() => void>()

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange)
  return () => listeners.delete(onChange)
}

/** Raised by the administration while something is overdue (the next month's tab). */
export function useRaiseAdminAlert(raised: boolean): void {
  useEffect(() => {
    late = raised
    listeners.forEach((notify) => notify())
  }, [raised])
}

/** Whether some administration task is overdue, for a dot elsewhere (the app's logo). */
export function useAdminAlert(): boolean {
  return useSyncExternalStore(subscribe, () => late)
}
