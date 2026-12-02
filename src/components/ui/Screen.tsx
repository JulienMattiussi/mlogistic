import type { ReactNode } from 'react'
import { mayLeave } from '@/lib/leaveGuard'
import { href } from '@/lib/useHashPath'
import { BackIcon } from './icons'
import { IconLink } from './IconLink'

interface Props {
  title: ReactNode
  /** Before the title, as the home cards show it (calendar, bike...). */
  icon?: ReactNode
  backTo?: string
  /** Shown at the end of the title row (a link to the settings, for instance). */
  actions?: ReactNode
  children: ReactNode
}

/**
 * Full-screen page frame, padded for the phone's notch and gesture bar.
 * Pinned to the screen's edges. Installed on an iPhone, under its translucent
 * status bar, Safari still takes that bar's height out of the page (`dvh` as
 * `inset-0`): the frame stopped that much short of the bottom, so it reaches
 * down by as much again. Positioned and clipped: an absolute element inside (screen-reader
 * text, say) stays within it instead of making the page scroll past its end.
 */
export function Screen({ title, icon, backTo, actions, children }: Props) {
  return (
    <div className="fixed inset-0 standalone:-bottom-[env(safe-area-inset-top)] flex flex-col overflow-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <header className="flex min-h-16 items-center gap-2 px-4 py-3">
        {backTo !== undefined && (
          <IconLink
            href={href(backTo)}
            label="Retour"
            onClick={(event) => {
              if (!mayLeave()) event.preventDefault()
            }}
            className="-ml-2"
          >
            <BackIcon className="size-6" />
          </IconLink>
        )}
        <h1 className="flex items-center gap-2 text-xl font-bold">
          {icon}
          {title}
        </h1>
        {actions && <div className="ml-auto flex items-center gap-1">{actions}</div>}
      </header>
      <main className="flex min-h-0 flex-1 flex-col px-4 pb-4">{children}</main>
    </div>
  )
}
