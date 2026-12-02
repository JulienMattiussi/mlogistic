import { useLayoutEffect } from 'react'
import { applyTheme } from '@/lib/theme'
import { useSettings } from './useSettings'

/** The saved theme on the page, from the first paint (no dark flash before a light one). */
export function useThemeSync(): void {
  const { theme } = useSettings()
  useLayoutEffect(() => applyTheme(theme), [theme])
}
