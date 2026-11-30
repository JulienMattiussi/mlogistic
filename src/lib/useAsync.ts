import { useCallback, useEffect, useRef, useState } from 'react'
import { isSetupError, messageOf } from './errors'

export type AsyncState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string; setup: boolean }
  | { status: 'ready'; data: T }

function fromCache<T>(cache: Map<string, T> | undefined, key: string): AsyncState<T> {
  const data = cache?.get(key)
  return data === undefined ? { status: 'loading' } : { status: 'ready', data }
}

/**
 * Loads data for `key`, again whenever the key changes. With a cache shared
 * by the screens, what was last loaded shows at once while it is read again.
 */
export function useAsync<T>(key: string, load: () => Promise<T>, cache?: Map<string, T>) {
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  })
  const [shown, setShown] = useState({ key, state: fromCache(cache, key) })
  if (shown.key !== key) setShown({ key, state: fromCache(cache, key) })
  const [reloads, setReloads] = useState(0)

  useEffect(() => {
    let live = true
    loadRef.current().then(
      (data) => {
        if (!live) return
        cache?.set(key, data)
        setShown({ key, state: { status: 'ready', data } })
      },
      (error: unknown) => {
        if (live) {
          setShown({
            key,
            state: { status: 'error', message: messageOf(error), setup: isSetupError(error) },
          })
        }
      },
    )
    return () => {
      live = false
    }
  }, [key, reloads, cache])

  const reload = useCallback(() => {
    setShown((current) =>
      current.state.status === 'error' ? { ...current, state: { status: 'loading' } } : current,
    )
    setReloads((n) => n + 1)
  }, [])

  /** Replaces the data on screen and in the cache (an optimistic write, or its undoing). */
  const setData = useCallback(
    (data: T) => {
      cache?.set(key, data)
      setShown({ key, state: { status: 'ready', data } })
    },
    [key, cache],
  )

  /** Reads the data again now, for a caller that needs it fresh (shown too); throws on failure. */
  const refresh = useCallback(async () => {
    const data = await loadRef.current()
    setData(data)
    return data
  }, [setData])

  return {
    state: shown.key === key ? shown.state : fromCache(cache, key),
    reload,
    refresh,
    setData,
  }
}
