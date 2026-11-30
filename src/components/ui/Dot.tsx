/** The red dot of something to do; `label` when it is the only sign of it. */
export function Dot({ label, className = '' }: { label?: string; className?: string }) {
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`size-2.5 shrink-0 rounded-full bg-danger ${className}`}
    />
  )
}
