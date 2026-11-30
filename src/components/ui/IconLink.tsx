import type { AnchorHTMLAttributes, ReactNode } from 'react'

interface Props extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'aria-label'> {
  /** What the link does, for screen readers: the icon says nothing. */
  label: string
  /** Opens outside the app (Sheets, say). */
  external?: boolean
  children: ReactNode
}

/** A link shown as a bare icon (back, settings, open in Sheets). */
export function IconLink({ label, external, className = '', children, ...props }: Props) {
  return (
    <a
      aria-label={label}
      {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
      className={`rounded-lg p-2 text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-accent ${className}`}
      {...props}
    >
      {children}
    </a>
  )
}
