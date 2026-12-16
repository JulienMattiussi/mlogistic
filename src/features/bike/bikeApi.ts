import type { IsoDate } from '@/lib/dates'
import { SetupError } from '@/lib/errors'
import { tabUrl } from '@/lib/google/spreadsheetId'
import { batchUpdate, freeSheetId, listTabs, type Tab } from '@/lib/google/tabs'
import { a1, readRange } from '@/lib/google/values'
import { removeTabImages } from '@/lib/tabImages'
import { normalizeText } from '@/lib/text'
import {
  computedRequests,
  monthDays,
  nextMonth,
  readBikeMonth,
  rideRequest,
  switchRequest,
  totalsFor,
  type BikeMonth,
} from './calculs'
import {
  ARCHIVED_RANGE,
  archiveRequests,
  findHistory,
  historyTitle,
  lastArchived,
  latestHistory,
  monthBlock,
  monthToFill,
} from './history'
import { recapOf, type Recap } from './recap'

interface Month {
  year: number
  /** 0 for January. */
  month: number
}

export type LoadedBikeMonth = BikeMonth & {
  tab: string
  sheetId: number
  url: string
  /** The month to fill: the one after the latest Historique (Calculs may lag behind). */
  target: Month
  /** The latest Historique's month, null when none: the one a recap can be shared of. */
  archived: Month | null
}

const CALCULS_RANGE = 'A1:S44'

async function calculsTab(token: string, spreadsheetId: string) {
  const tabs = await listTabs(token, spreadsheetId)
  const tab = tabs.find(({ title }) => normalizeText(title) === 'calculs')
  if (!tab) {
    throw new SetupError('Pas d’onglet Calculs dans le Sheet vélo : vérifie-le dans les réglages.')
  }
  return { tabs, tab }
}

export async function loadBikeMonth(
  token: string,
  spreadsheetId: string,
): Promise<LoadedBikeMonth> {
  const { tabs, tab } = await calculsTab(token, spreadsheetId)
  const grid = await readRange(token, spreadsheetId, a1(tab.title, CALCULS_RANGE))
  const calculs = readBikeMonth(grid)
  return {
    ...calculs,
    tab: tab.title,
    sheetId: tab.sheetId,
    url: tabUrl(spreadsheetId, tab.sheetId),
    target: monthToFill(tabs, calculs),
    archived: lastArchived(tabs),
  }
}

const same = (a: Month, b: Month) => a.year === b.year && a.month === b.month

/** Calculs P4:S44 kept as an Historique (created, or updated if there): the requests. */
async function archive(
  token: string,
  spreadsheetId: string,
  tabs: Tab[],
  calculs: { tab: string; sheetId: number },
  of: Month,
) {
  const title = historyTitle(of.year, of.month)
  const existing = findHistory(tabs, of.year, of.month)
  const block = monthBlock(
    await readRange(token, spreadsheetId, a1(calculs.tab, ARCHIVED_RANGE)),
    of.year,
    of.month,
  )
  return {
    title: existing?.title ?? title,
    created: !existing,
    requests: archiveRequests(
      calculs.sheetId,
      existing,
      latestHistory(tabs),
      freeSheetId(tabs),
      title,
      block,
    ),
  }
}

/** For each month and number of rides: the requests for a sheet without its formulas (none otherwise). */
async function computed(token: string, spreadsheetId: string, calculs: LoadedBikeMonth) {
  const formulas = await readRange(token, spreadsheetId, a1(calculs.tab, CALCULS_RANGE), 'FORMULA')
  return (of: Month, rides: number) =>
    computedRequests(calculs.sheetId, formulas, of, totalsFor(rides, calculs))
}

/**
 * Writes the rides of the month to fill. When Calculs is still on an earlier
 * month, that month is first archived (if not yet) and Calculs switched over:
 * all in one batch, whole or not at all. Returns the Historique created, if any.
 */
export async function saveMonth(
  token: string,
  spreadsheetId: string,
  calculs: LoadedBikeMonth,
  ridden: Set<IsoDate>,
): Promise<string | null> {
  const { target } = calculs
  const rides = rideRequest(calculs.sheetId, { days: monthDays(target.year, target.month) }, ridden)
  const computedFor = await computed(token, spreadsheetId, calculs)
  if (same(calculs, target)) {
    await batchUpdate(token, spreadsheetId, [rides, ...computedFor(target, ridden.size)])
    return null
  }
  const { tabs } = await calculsTab(token, spreadsheetId)
  // The archive copies what Calculs shows: right first, when no formula sees to it.
  const settled = computedFor(calculs, calculs.days.filter((day) => day.ridden).length)
  if (settled.length > 0) await batchUpdate(token, spreadsheetId, settled)
  const lagging = findHistory(tabs, calculs.year, calculs.month)
    ? null
    : await archive(token, spreadsheetId, tabs, calculs, calculs)
  await batchUpdate(token, spreadsheetId, [
    ...(lagging?.requests ?? []),
    ...switchRequest(calculs.sheetId, target.year, target.month),
    rides,
    ...computedFor(target, ridden.size),
  ])
  if (lagging) await removeTabImages(token, spreadsheetId, lagging.title)
  return lagging?.title ?? null
}

/**
 * Closes the month to fill, even before its end: its rides written, its
 * Historique created (or updated), then Calculs moved on to the next month,
 * emptied. The archive reads Calculs once written, totals worked out by the
 * sheet: two steps, the first one being an ordinary save.
 */
export async function closeMonth(
  token: string,
  spreadsheetId: string,
  calculs: LoadedBikeMonth,
  ridden: Set<IsoDate>,
): Promise<{ title: string; created: boolean }> {
  await saveMonth(token, spreadsheetId, calculs, ridden)
  const { tabs } = await calculsTab(token, spreadsheetId)
  const kept = await archive(token, spreadsheetId, tabs, calculs, calculs.target)
  const next = nextMonth(calculs.target)
  const computedFor = await computed(token, spreadsheetId, calculs)
  await batchUpdate(token, spreadsheetId, [
    ...kept.requests,
    ...switchRequest(calculs.sheetId, next.year, next.month),
    rideRequest(calculs.sheetId, { days: monthDays(next.year, next.month) }, new Set()),
    ...computedFor(next, 0),
  ])
  if (kept.created) await removeTabImages(token, spreadsheetId, kept.title)
  return { title: kept.title, created: kept.created }
}

/** A closed month as its Historique holds it, for the Discord recap. */
export async function readRecap(token: string, spreadsheetId: string, of: Month): Promise<Recap> {
  const tabs = await listTabs(token, spreadsheetId)
  const tab = findHistory(tabs, of.year, of.month)
  if (!tab) throw new Error(`Pas d’onglet ${historyTitle(of.year, of.month)} dans le Sheet vélo.`)
  const block = await readRange(token, spreadsheetId, a1(tab.title, 'A1:D41'))
  return recapOf(block, of.year, of.month)
}
