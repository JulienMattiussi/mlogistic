import { serialOf } from '@/lib/dates'
import {
  addPermission,
  copyFile,
  getFile,
  listPermissions,
  trashFile,
  type DriveFile,
  type Permission,
} from '@/lib/google/drive'
import { batchUpdate, listTabs, type Tab } from '@/lib/google/tabs'
import { officialHolidays } from '@/lib/holidaysApi'
import { normalizeText } from '@/lib/text'
import { findMonthTab } from '../month'
import { buildMonth, type CreatedMonth } from './buildMonth'
import { removeTabImages } from '@/lib/tabImages'
import { presenceTabName } from './nextMonth'

export interface CreatedYear extends CreatedMonth {
  spreadsheetId: string
  /** About the workbook itself: sharing, holidays. */
  notes: string[]
  /** Who owned last year's workbook, when someone else than the user: to hand the new one over. */
  previousOwner: { email: string; name: string } | null
}

/** The same name with the next year in it (« TEST Planning Pointage Bureau 2027 »). */
export function nextYearName(name: string, year: number): string {
  return name.includes(String(year))
    ? name.replace(String(year), String(year + 1))
    : `${name} ${year + 1}`
}

/**
 * A copy is shared with nobody but its creator: everyone the old workbook
 * was shared with gets the same access, without Google's e-mail. An owner
 * becomes an editor (a workbook has one owner: its creator).
 */
async function copySharing(
  token: string,
  shares: Permission[],
  toId: string,
  me: string,
): Promise<string[]> {
  const others = shares.filter(
    (share) => !(share.type === 'user' && share.emailAddress?.toLowerCase() === me.toLowerCase()),
  )
  const failed: Permission[] = []
  for (const share of others) {
    // Only what may be written: the name (displayName) is read only.
    const { type, emailAddress, domain, allowFileDiscovery } = share
    const role = share.role === 'owner' ? 'writer' : share.role
    await addPermission(token, toId, {
      type,
      role,
      emailAddress,
      domain,
      allowFileDiscovery,
    }).catch(() => failed.push(share))
  }
  const copied = others.length - failed.length
  return [
    `${copied} ${copied > 1 ? 'partages recopiés' : 'partage recopié'} depuis le classeur précédent.`,
    ...failed.map(
      (share) =>
        `À vérifier : partage non recopié (${share.emailAddress ?? share.domain ?? share.type}).`,
    ),
  ]
}

/**
 * Dates as values with a date format: last year's were `=date(...)`
 * formulas, which gave the cells their format; plain numbers would show as
 * serials (46388) without it.
 */
async function writeHolidays(token: string, spreadsheetId: string, tab: Tab, year: number) {
  const { holidays, official } = await officialHolidays(year)
  const dateFormat = { numberFormat: { type: 'DATE', pattern: 'dd/mm/yyyy' } }
  await batchUpdate(token, spreadsheetId, [
    {
      updateCells: {
        start: { sheetId: tab.sheetId, rowIndex: 0, columnIndex: 0 },
        rows: holidays.map(({ label, date }) => ({
          values: [
            date
              ? {
                  userEnteredValue: { numberValue: serialOf(year, date.month, date.day) },
                  userEnteredFormat: dateFormat,
                }
              : { userEnteredValue: { stringValue: 'plus férié' } },
            { userEnteredValue: { stringValue: label } },
          ],
        })),
        fields: 'userEnteredValue,userEnteredFormat.numberFormat',
      },
    },
  ])
  return official
    ? []
    : ['À vérifier : calendrier officiel injoignable, jours fériés calculés par l’app.']
}

/**
 * The next year's workbook: a copy of this one (same folder when the user can
 * see it, same shared drive if any; the user owns the copy) with only JOURS-FERIES, rewritten for the year, and a
 * January built from December, like any new month.
 */
export async function createNewYear(
  token: string,
  spreadsheetId: string,
  year: number,
  me: string,
): Promise<CreatedYear> {
  const file = await getFile(token, spreadsheetId)
  const copyId = await copyFile(token, file, nextYearName(file.name, year))
  try {
    return await fillNewYear(token, file, copyId, year, me)
  } catch (error) {
    // Nothing half done left behind: the copy goes to the bin.
    await trashFile(token, copyId).catch(() => undefined)
    throw error
  }
}

/** Everything after the copy: sharing, tabs, holidays, January. */
async function fillNewYear(
  token: string,
  file: DriveFile,
  copyId: string,
  year: number,
  me: string,
): Promise<CreatedYear> {
  const spreadsheetId = file.id
  const shares = file.driveId ? [] : await listPermissions(token, spreadsheetId).catch(() => null)
  const notes = file.driveId
    ? [`Dans un Drive partagé : l’équipe y a accès comme au classeur ${year}.`]
    : shares
      ? await copySharing(token, shares, copyId, me)
      : [
          `À vérifier : partages du classeur ${year} illisibles (réservés à son propriétaire ?), à refaire à la main.`,
        ]
  const owner = shares?.find((share) => share.role === 'owner' && share.emailAddress)
  const previousOwner =
    owner && owner.emailAddress!.toLowerCase() !== me.toLowerCase()
      ? { email: owner.emailAddress!, name: owner.displayName ?? owner.emailAddress! }
      : null
  if (!file.parents?.length) {
    notes.push(
      `À vérifier : dossier du classeur ${year} inaccessible, la copie est dans ton Drive.`,
    )
  }

  const tabs = await listTabs(token, copyId)
  const title = findMonthTab(
    tabs.map((tab) => tab.title),
    11,
  )
  const december = tabs.find((tab) => tab.title === title)
  if (!december) throw new Error(`Pas d’onglet Décembre dans le classeur ${year}.`)
  const holidaysTab = tabs.find((tab) => normalizeText(tab.title) === 'jours-feries')
  if (!holidaysTab) notes.push('À vérifier : pas d’onglet JOURS-FERIES à mettre à jour.')

  const created = await buildMonth(
    token,
    copyId,
    tabs,
    { source: december, month: 0, title: presenceTabName(0) },
    year + 1,
    {
      alsoRequests: tabs
        .filter((tab) => tab.sheetId !== holidaysTab?.sheetId)
        .map((tab) => ({ deleteSheet: { sheetId: tab.sheetId } })),
      beforeChecks: async () => {
        if (holidaysTab) notes.push(...(await writeHolidays(token, copyId, holidaysTab, year + 1)))
      },
    },
  )
  if (holidaysTab) {
    // Last year's images there (a calendar of its holidays, say) are out of date.
    const removed = await removeTabImages(token, copyId, holidaysTab.title)
    if (removed) {
      notes.push(
        `Réparé : ${removed} ${removed > 1 ? 'images retirées' : 'image retirée'} de ${holidaysTab.title}.`,
      )
    } else if (removed === null) {
      notes.push(
        `À vérifier : retire de ${holidaysTab.title} les images de l’an passé, s’il y en a.`,
      )
    }
  }
  return { ...created, spreadsheetId: copyId, notes, previousOwner }
}

/** The new workbook goes to the bin (recoverable there for a while). */
export async function cancelNewYear(token: string, spreadsheetId: string): Promise<void> {
  await trashFile(token, spreadsheetId)
}
