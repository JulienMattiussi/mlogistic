import { spreadsheetIdOf } from '@/lib/google/spreadsheetId'
import type { ReminderTime } from '@/lib/notifications'
import { readJson, writeJson } from '@/lib/storage'
import { THEMES, type Theme } from '@/lib/theme'

/** One presence workbook per year (« Planning Pointage Bureau 2026 »...). */
export interface PresenceSheet {
  year: number
  url: string
}

/** A phone reminder, set in the settings. */
export interface ReminderSetting extends ReminderTime {
  enabled: boolean
}

/** Kept on the phone only. A new option: a field here, its default, then its input on the screen. */
export interface Settings {
  presenceSheets: PresenceSheet[]
  bikeSheetUrl: string
  /** The user's name as written in column A of the presence sheet; the Google name when empty. */
  presenceName: string
  /**
   * The usual week, Monday to Friday, each day as the sheet writes it (`P`,
   * `P/T`), empty when it varies. Applied on demand to the days left empty.
   */
  weekRhythm: string[]
  /** Public IPs of the office boxes (the main one and the backup). */
  officeIps: string[]
  /** Android checks in the background whether the phone is on the office network. */
  officeDetection: boolean
  /** The bike recap's message, the summary added under it; the default one when empty. */
  recapMessage: string
  theme: Theme
  reminders: {
    /** The bike month still to close. */
    bikeClosing: ReminderSetting
    /** The presence workbook's next tab still to create (admins only). */
    nextMonth: ReminderSetting
  }
}

export type TextSetting = 'bikeSheetUrl' | 'presenceName' | 'recapMessage'

export const DEFAULT_SETTINGS: Settings = {
  presenceSheets: [],
  bikeSheetUrl: '',
  presenceName: '',
  weekRhythm: ['', '', '', '', ''],
  officeIps: [],
  officeDetection: true,
  recapMessage: '',
  theme: 'system',
  reminders: {
    bikeClosing: { enabled: true, daysBefore: 0, hour: 17 },
    nextMonth: { enabled: true, daysBefore: 5, hour: 9 },
  },
}

/** The bike recap's message when the user wrote none. */
export const DEFAULT_RECAP_MESSAGE = 'Bonjour, voici mes trajets vélo du mois.'

const KEY = 'mlogistic.settings'

type Stored = Partial<Settings> & {
  /** Before the yearly sheets: a single presence sheet, the current year's. */
  presenceSheetUrl?: unknown
}

/** A stored reminder, its default for anything missing or of the wrong kind. */
function reminderOf(stored: unknown, fallback: ReminderSetting): ReminderSetting {
  const value = (typeof stored === 'object' && stored !== null ? stored : {}) as Record<
    string,
    unknown
  >
  const whole = (key: 'daysBefore' | 'hour') =>
    Number.isInteger(value[key]) ? (value[key] as number) : fallback[key]
  return {
    enabled: typeof value.enabled === 'boolean' ? value.enabled : fallback.enabled,
    daysBefore: whole('daysBefore'),
    hour: whole('hour'),
  }
}

function presenceSheetsOf(stored: Stored, today: Date): PresenceSheet[] {
  if (Array.isArray(stored.presenceSheets)) {
    return stored.presenceSheets.filter(
      (sheet): sheet is PresenceSheet =>
        typeof sheet?.year === 'number' && typeof sheet?.url === 'string',
    )
  }
  if (typeof stored.presenceSheetUrl === 'string' && stored.presenceSheetUrl.trim()) {
    return [{ year: today.getFullYear(), url: stored.presenceSheetUrl.trim() }]
  }
  return []
}

export function loadSettings(today: Date = new Date()): Settings {
  return settingsFrom(readJson<unknown>(KEY), today)
}

/** Settings as stored (on the phone, in Drive), completed and checked. */
export function settingsFrom(raw: unknown, today: Date = new Date()): Settings {
  const stored: Stored = typeof raw === 'object' && raw !== null ? (raw as Stored) : {}
  const text = (key: TextSetting) => (typeof stored[key] === 'string' ? stored[key] : '')
  const officeIps = Array.isArray(stored.officeIps)
    ? stored.officeIps.filter((ip): ip is string => typeof ip === 'string')
    : []
  const weekRhythm =
    Array.isArray(stored.weekRhythm) &&
    stored.weekRhythm.length === 5 &&
    stored.weekRhythm.every((day) => typeof day === 'string')
      ? stored.weekRhythm
      : DEFAULT_SETTINGS.weekRhythm
  return {
    presenceSheets: presenceSheetsOf(stored, today),
    bikeSheetUrl: text('bikeSheetUrl'),
    presenceName: text('presenceName'),
    weekRhythm,
    officeIps,
    officeDetection:
      typeof stored.officeDetection === 'boolean'
        ? stored.officeDetection
        : DEFAULT_SETTINGS.officeDetection,
    recapMessage: text('recapMessage'),
    theme: THEMES.includes(stored.theme as Theme)
      ? (stored.theme as Theme)
      : DEFAULT_SETTINGS.theme,
    reminders: {
      bikeClosing: reminderOf(
        stored.reminders?.bikeClosing,
        DEFAULT_SETTINGS.reminders.bikeClosing,
      ),
      nextMonth: reminderOf(stored.reminders?.nextMonth, DEFAULT_SETTINGS.reminders.nextMonth),
    },
  }
}

const SAVED_AT = 'mlogistic.settings.savedAt'

/**
 * When the phone's settings were last saved (ms): 0 when saved before this
 * was kept, null when there are none. Drive's copy has its own: the newer wins.
 */
export function loadSavedAt(): number | null {
  const savedAt = readJson<unknown>(SAVED_AT)
  if (typeof savedAt === 'number') return savedAt
  return readJson<unknown>(KEY) === null ? null : 0
}

export function storeSettings(settings: Settings, savedAt: number): void {
  writeJson(KEY, settings)
  writeJson(SAVED_AT, savedAt)
}

/** The presence workbook of that year, null when none is set. */
export function presenceSheetFor(settings: Settings, year: number): string | null {
  const sheet = settings.presenceSheets.find((candidate) => candidate.year === year)
  return sheet ? spreadsheetIdOf(sheet.url) : null
}

const NOT_A_SHEET = 'Ce n’est pas une URL de Google Sheet.'

export interface SettingsErrors {
  bikeSheetUrl?: string
  /** By year. */
  presenceSheets: Record<number, string>
}

export function validateSettings(settings: Settings): SettingsErrors {
  const errors: SettingsErrors = { presenceSheets: {} }
  for (const { year, url } of settings.presenceSheets) {
    if (url.trim() && !spreadsheetIdOf(url)) errors.presenceSheets[year] = NOT_A_SHEET
  }
  if (settings.bikeSheetUrl.trim() && !spreadsheetIdOf(settings.bikeSheetUrl)) {
    errors.bikeSheetUrl = NOT_A_SHEET
  }
  return errors
}

export function hasErrors(errors: SettingsErrors): boolean {
  return Boolean(errors.bikeSheetUrl) || Object.keys(errors.presenceSheets).length > 0
}

export function isConfigured(settings: Settings): boolean {
  return settings.presenceSheets.length > 0 && Boolean(settings.bikeSheetUrl.trim())
}

/** As saved: trimmed, years without a URL dropped, years in order. */
export function trimmed(settings: Settings): Settings {
  return {
    presenceSheets: settings.presenceSheets
      .map(({ year, url }) => ({ year, url: url.trim() }))
      .filter(({ url }) => url)
      .sort((a, b) => a.year - b.year),
    bikeSheetUrl: settings.bikeSheetUrl.trim(),
    presenceName: settings.presenceName.trim(),
    weekRhythm: settings.weekRhythm,
    officeIps: settings.officeIps,
    officeDetection: settings.officeDetection,
    recapMessage: settings.recapMessage.trim(),
    theme: settings.theme,
    reminders: settings.reminders,
  }
}
