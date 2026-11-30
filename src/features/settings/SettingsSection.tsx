import { useId, type ReactNode } from 'react'

interface Props {
  title: string
  icon: ReactNode
  children: ReactNode
}

export function SettingsSection({ title, icon, children }: Props) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className="flex shrink-0 flex-col gap-4 rounded-xl border border-border p-4"
    >
      <h2
        id={id}
        className="flex items-center gap-2 text-sm font-semibold tracking-wide text-muted uppercase"
      >
        {icon}
        {title}
      </h2>
      {children}
    </section>
  )
}
