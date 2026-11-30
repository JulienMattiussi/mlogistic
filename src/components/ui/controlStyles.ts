/** An input's (or select's) look, red-bordered when wrong: shared by every form control. */
export function controlClasses(invalid = false): string {
  return `rounded-xl border bg-surface p-3 text-fg placeholder:text-muted focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-40 ${
    invalid ? 'border-danger' : 'border-border'
  }`
}
