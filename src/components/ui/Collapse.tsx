import { useEffect, useState, type ReactNode } from 'react'
import { COLLAPSE_MS } from '@/lib/motion'

/**
 * Unfolds its content to its natural height, and folds it back before
 * unmounting it. Opening starts from zero height through `@starting-style`.
 */
export function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  const [mounted, setMounted] = useState(open)
  if (open && !mounted) setMounted(true)

  useEffect(() => {
    if (open) return
    const timer = window.setTimeout(() => setMounted(false), COLLAPSE_MS)
    return () => window.clearTimeout(timer)
  }, [open])

  if (!mounted) return null
  return (
    <div
      inert={!open}
      className={`grid transition-[grid-template-rows] duration-250 ease-out motion-reduce:transition-none ${
        open ? 'grid-rows-[1fr] starting:grid-rows-[0fr]' : 'grid-rows-[0fr]'
      }`}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  )
}
