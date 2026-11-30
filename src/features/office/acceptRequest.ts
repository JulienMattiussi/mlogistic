import { useSyncExternalStore } from 'react'

/**
 * The notification's button was tapped: today's suggestion is to be written
 * as soon as the home screen has it. Shared by the listener (in App) and the
 * card that writes.
 */
let pending = false
const listeners = new Set<() => void>()

function set(value: boolean) {
  pending = value
  listeners.forEach((notify) => notify())
}

export const requestAccept = () => set(true)
const clear = () => set(false)

export function useAcceptRequest(): [boolean, () => void] {
  const value = useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange)
      return () => listeners.delete(onChange)
    },
    () => pending,
  )
  return [value, clear]
}
