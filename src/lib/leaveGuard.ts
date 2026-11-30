import { useEffect } from 'react'

let guard: (() => boolean) | null = null

/** Whether the current screen lets the user go away (asking first when it has unsaved changes). */
export function mayLeave(): boolean {
  return guard ? guard() : true
}

/**
 * While `active`, leaving the screen by its back arrow or Android's back
 * button asks for confirmation first. Checked before navigating: once the
 * hash has changed, the screen and its unsaved state are already gone.
 */
export function useLeaveGuard(active: boolean, question: string): void {
  useEffect(() => {
    if (!active) return
    const ask = () => window.confirm(question)
    guard = ask
    return () => {
      if (guard === ask) guard = null
    }
  }, [active, question])
}
