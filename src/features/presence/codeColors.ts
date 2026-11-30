import type { Code } from './codes'

/** Whole class names, for Tailwind to find them. */
export const SELECTED: Record<Code, string> = {
  P: 'border-code-p bg-code-p text-on-code',
  T: 'border-code-t bg-code-t text-on-code',
  A: 'border-code-a bg-code-a text-on-code',
  D: 'border-code-d bg-code-d text-on-code',
  S: 'border-code-s bg-code-s text-on-code',
}

/** Not chosen: the code's color on the letter and the border only. */
export const UNSELECTED: Record<Code, string> = {
  P: 'border-code-p/50 text-code-p',
  T: 'border-code-t/50 text-code-t',
  A: 'border-code-a/50 text-code-a',
  D: 'border-code-d/50 text-code-d',
  S: 'border-code-s/50 text-code-s',
}

/** A code's color as a CSS value, for the two-tone half-day badge. */
export function codeColor(code: Code | null): string {
  return code ? `var(--code-${code.toLowerCase()})` : 'var(--code-s)'
}
