export type ButtonVariant = 'primary' | 'secondary'
export type ButtonSize = 'md' | 'sm'

const BASE =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition select-none ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-95 ' +
  'disabled:opacity-40 disabled:active:scale-100'

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-on-accent hover:bg-accent-strong',
  secondary: 'bg-surface text-fg border border-border hover:bg-surface-2',
}

const SIZES: Record<ButtonSize, string> = {
  md: 'px-5 py-3',
  sm: 'px-3 py-2 text-sm',
}

export function buttonClasses(variant: ButtonVariant, extra = '', size: ButtonSize = 'md'): string {
  return `${BASE} ${SIZES[size]} ${VARIANTS[variant]} ${extra}`.trim()
}
