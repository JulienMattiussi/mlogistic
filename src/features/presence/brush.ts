import { useState } from 'react'
import { readJson, writeJson } from '@/lib/storage'
import { CODES, type Code } from './codes'

const KEY = 'mlogistic.brush'

/**
 * The code a tap on a day's badge applies in the month view: the last one
 * picked there (P at first), kept on the phone.
 */
export function useBrush(): [Code, (code: Code) => void] {
  const [code, setCode] = useState<Code>(() => {
    const stored = readJson<unknown>(KEY)
    return CODES.find((entry) => entry.code === stored)?.code ?? 'P'
  })
  const pick = (next: Code) => {
    setCode(next)
    writeJson(KEY, next)
  }
  return [code, pick]
}
