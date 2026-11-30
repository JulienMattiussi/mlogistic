import { useEffect, useState, type ReactNode } from 'react'
import { prefersReducedMotion, SCREEN_SLIDE_MS } from '@/lib/motion'

interface Props {
  path: string
  render: (path: string) => ReactNode
  /** How deep a screen is: going deeper slides the new one in from the right, going back slides the old one out to the right. */
  depth: (path: string) => number
}

interface State {
  path: string
  /** Screen being covered (forward) or lifted away (back), until the slide ends. */
  from: string | null
  direction: 'forward' | 'back'
}

/**
 * Each screen is keyed by its path, so the one sliding away stays mounted with
 * its state. It is `inert` only, not `aria-hidden`: it may still hold the focus
 * of the link just tapped, which `inert` takes away and `aria-hidden` refuses.
 */
export function ScreenTransition({ path, render, depth }: Props) {
  const [state, setState] = useState<State>({ path, from: null, direction: 'forward' })
  if (state.path !== path) {
    setState({
      path,
      from: prefersReducedMotion() ? null : state.path,
      direction: depth(path) >= depth(state.path) ? 'forward' : 'back',
    })
  }

  useEffect(() => {
    if (state.from === null) return
    const timer = window.setTimeout(() => setState((s) => ({ ...s, from: null })), SCREEN_SLIDE_MS)
    return () => window.clearTimeout(timer)
  }, [state.from, state.path])

  const { from, direction } = state
  const layer = (layerPath: string, animation: string | null, leaving = false) => (
    <div
      key={layerPath}
      inert={leaving}
      className={from === null ? '' : `fixed inset-0 bg-bg ${animation ?? ''}`}
    >
      {render(layerPath)}
    </div>
  )

  if (from === null) return layer(state.path, null)
  return direction === 'forward' ? (
    <>
      {layer(from, 'animate-screen-behind', true)}
      {layer(state.path, 'animate-screen-in')}
    </>
  ) : (
    <>
      {layer(state.path, 'animate-screen-from-behind')}
      {layer(from, 'animate-screen-out', true)}
    </>
  )
}
