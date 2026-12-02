import { useSyncExternalStore } from 'react'
import type { AcceptRequest } from '@/lib/officeWatch'

/**
 * The notification's button was tapped: what it proposed is to be written as
 * soon as the home screen has today. Shared by the listener (in App) and the
 * card that writes.
 */
let pending: AcceptRequest | null = null
const listeners = new Set<() => void>()

function set(value: AcceptRequest | null) {
  pending = value
  listeners.forEach((notify) => notify())
}

export const requestAccept = (request: AcceptRequest) => set(request)
const clear = () => set(null)

export function useAcceptRequest(): [AcceptRequest | null, () => void] {
  const value = useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange)
      return () => listeners.delete(onChange)
    },
    () => pending,
  )
  return [value, clear]
}
