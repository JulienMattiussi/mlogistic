/** Kept in step with the durations of the animations in index.css. */
export const SCREEN_SLIDE_MS = 280
export const COLLAPSE_MS = 250

export function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}
