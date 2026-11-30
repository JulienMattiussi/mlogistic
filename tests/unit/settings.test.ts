import { beforeEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_SETTINGS,
  isConfigured,
  loadSettings,
  presenceSheetFor,
  storeSettings,
  trimmed,
  validateSettings,
} from '@/features/settings/settings'
import { spreadsheetIdOf } from '@/lib/google/spreadsheetId'

const ID = '1FakeBikeSheetForTests000000000000000000000'
const URL = `https://docs.google.com/spreadsheets/d/${ID}/edit?gid=1677593993#gid=1677593993`

beforeEach(() => localStorage.clear())

describe('spreadsheetIdOf', () => {
  it('finds the ID in a Sheets URL, whatever follows it', () => {
    expect(spreadsheetIdOf(URL)).toBe(ID)
    expect(spreadsheetIdOf(`  https://docs.google.com/spreadsheets/d/${ID}  `)).toBe(ID)
  })

  it('accepts the bare ID', () => {
    expect(spreadsheetIdOf(ID)).toBe(ID)
  })

  it('rejects anything else', () => {
    expect(spreadsheetIdOf('https://docs.google.com/document/d/abc/edit')).toBeNull()
    expect(spreadsheetIdOf('mon sheet')).toBeNull()
  })
})

describe('validateSettings', () => {
  it('lets the sheets be empty, but not wrong', () => {
    expect(validateSettings(DEFAULT_SETTINGS)).toEqual({ presenceSheets: {} })
    expect(
      validateSettings({
        ...DEFAULT_SETTINGS,
        presenceSheets: [{ year: 2027, url: 'mon sheet' }],
        bikeSheetUrl: 'n’importe quoi',
      }),
    ).toEqual({
      presenceSheets: { 2027: 'Ce n’est pas une URL de Google Sheet.' },
      bikeSheetUrl: 'Ce n’est pas une URL de Google Sheet.',
    })
  })
})

describe('isConfigured', () => {
  it('needs a presence sheet and the bike sheet, not the name', () => {
    expect(isConfigured({ ...DEFAULT_SETTINGS, bikeSheetUrl: URL })).toBe(false)
    expect(
      isConfigured({
        ...DEFAULT_SETTINGS,
        presenceSheets: [{ year: 2026, url: URL }],
        bikeSheetUrl: URL,
      }),
    ).toBe(true)
  })
})

describe('presenceSheetFor', () => {
  it('picks the workbook of the year', () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      presenceSheets: [
        { year: 2026, url: URL },
        {
          year: 2027,
          url: 'https://docs.google.com/spreadsheets/d/next-year-workbook-id-000/edit',
        },
      ],
    }
    expect(presenceSheetFor(settings, 2026)).toBe(ID)
    expect(presenceSheetFor(settings, 2027)).toBe('next-year-workbook-id-000')
    expect(presenceSheetFor(settings, 2028)).toBeNull()
  })
})

describe('trimmed', () => {
  it('drops the years left empty and sorts the others', () => {
    expect(
      trimmed({
        ...DEFAULT_SETTINGS,
        presenceSheets: [
          { year: 2027, url: ` ${URL} ` },
          { year: 2028, url: '  ' },
          { year: 2026, url: URL },
        ],
      }).presenceSheets,
    ).toEqual([
      { year: 2026, url: URL },
      { year: 2027, url: URL },
    ])
  })
})

describe('loadSettings', () => {
  it('fills options missing from what an older version stored', () => {
    localStorage.setItem('mlogistic.settings', JSON.stringify({ bikeSheetUrl: URL }))
    expect(loadSettings()).toEqual({ ...DEFAULT_SETTINGS, bikeSheetUrl: URL })
  })

  it('completes a stored reminder with the defaults', () => {
    localStorage.setItem(
      'mlogistic.settings',
      JSON.stringify({ reminders: { bikeClosing: { enabled: false, hour: 'tard' } } }),
    )
    expect(loadSettings().reminders).toEqual({
      bikeClosing: { enabled: false, daysBefore: 0, hour: 17 },
      nextMonth: DEFAULT_SETTINGS.reminders.nextMonth,
    })
  })

  it('turns the single presence sheet of before into this year’s', () => {
    localStorage.setItem('mlogistic.settings', JSON.stringify({ presenceSheetUrl: URL }))
    expect(loadSettings(new Date(2026, 10, 30)).presenceSheets).toEqual([{ year: 2026, url: URL }])
  })

  it('reads back what was stored, and ignores garbage', () => {
    storeSettings({ ...DEFAULT_SETTINGS, presenceName: 'Julien Mattiussi' })
    expect(loadSettings().presenceName).toBe('Julien Mattiussi')
    localStorage.setItem('mlogistic.settings', '42')
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
  })
})
