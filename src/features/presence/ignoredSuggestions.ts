import { useState } from 'react'
import { localIsoDate } from '@/lib/dates'
import { readJson, writeJson } from '@/lib/storage'
import type { OfficeSuggestion } from './officeSuggestion'

const KEY = 'mlogistic.ignoredSuggestions'

interface Stored {
  date: string
  ignored: string[]
}

const keyOf = (suggestion: NonNullable<OfficeSuggestion>) => JSON.stringify(suggestion)

/**
 * The office suggestions turned down today, kept on the phone: one ignored
 * does not come back when the app reopens. Forgotten the next day.
 */
export function useIgnoredSuggestions(): [
  (suggestion: NonNullable<OfficeSuggestion>) => boolean,
  (suggestion: NonNullable<OfficeSuggestion>) => void,
] {
  const today = localIsoDate()
  const [ignored, setIgnored] = useState<string[]>(() => {
    const stored = readJson<Stored>(KEY)
    return stored?.date === today && Array.isArray(stored.ignored) ? stored.ignored : []
  })
  const isIgnored = (suggestion: NonNullable<OfficeSuggestion>) =>
    ignored.includes(keyOf(suggestion))
  const ignore = (suggestion: NonNullable<OfficeSuggestion>) => {
    const next = [...ignored, keyOf(suggestion)]
    setIgnored(next)
    writeJson(KEY, { date: today, ignored: next } satisfies Stored)
  }
  return [isIgnored, ignore]
}
