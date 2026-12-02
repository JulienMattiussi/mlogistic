import { useSyncExternalStore } from 'react'
import { loadSettings, storeSettings, type Settings } from './settings'

let current: Settings | null = null
const listeners = new Set<() => void>()

function snapshot(): Settings {
  current ??= loadSettings()
  return current
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange)
  return () => listeners.delete(onChange)
}

/** Saved on the phone, now: Drive's copy follows (settingsSync.ts). */
export function saveSettings(settings: Settings): void {
  replaceSettings(settings, Date.now())
}

/** As saved at that time: Drive's copy, when newer. */
export function replaceSettings(settings: Settings, savedAt: number): void {
  storeSettings(settings, savedAt)
  current = settings
  listeners.forEach((notify) => notify())
}

/** Sets the presence workbook of a year (a new year's, once created). */
export function setPresenceSheet(year: number, url: string): void {
  const settings = snapshot()
  const others = settings.presenceSheets.filter((sheet) => sheet.year !== year)
  saveSettings({
    ...settings,
    presenceSheets: [...others, { year, url }].sort((a, b) => a.year - b.year),
  })
}

/** Takes a year's presence workbook out of the settings. */
export function unsetPresenceSheet(year: number): void {
  const settings = snapshot()
  saveSettings({
    ...settings,
    presenceSheets: settings.presenceSheets.filter((sheet) => sheet.year !== year),
  })
}

/** The settings, shared by every screen and updated as soon as they are saved. */
export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, snapshot)
}
