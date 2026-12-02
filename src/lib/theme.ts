/** `system`: as the phone is set (light or dark), followed live. */
export type Theme = 'system' | 'light' | 'dark'

export const THEMES: readonly Theme[] = ['system', 'light', 'dark']

const LIGHT = '(prefers-color-scheme: light)'

/**
 * Sets the theme on <html> (theme.css reads it) and the browser's bar color
 * to the page's background. Returns the way to stop following the phone.
 */
export function applyTheme(theme: Theme): () => void {
  const media = window.matchMedia?.(LIGHT)
  const apply = () => {
    const light = theme === 'light' || (theme === 'system' && Boolean(media?.matches))
    const root = document.documentElement
    root.dataset.theme = light ? 'light' : 'dark'
    const background = getComputedStyle(root).getPropertyValue('--bg').trim()
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)
  }
  apply()
  if (theme !== 'system' || !media) return () => undefined
  media.addEventListener('change', apply)
  return () => media.removeEventListener('change', apply)
}
