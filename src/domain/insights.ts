import { merchantKey } from './categorize'
import { CATEGORY_BY_ID } from './categories'
import type { Entry } from './types'

/**
 * Shopping insights, computed on this device from the ledger.
 *
 * This is deliberately not a live price agent. Finding what is actually on sale
 * this week needs a flyer data source, and a browser cannot fetch one directly
 * — cross-origin rules block it, so it would take a server, an API key, and
 * sending someone's shopping history off their phone. That is a different
 * product with a different privacy promise.
 *
 * What is honest and useful without any of that: read the buying pattern that
 * is already recorded here, work out what repeats and roughly when it is due
 * again, and hand the user a ready-made search they can choose to open.
 */

export interface RepeatPurchase {
  key: string
  /** Most recent spelling of the merchant, which reads better than the key. */
  merchant: string
  categoryId: string
  visits: number
  totalSpent: number
  averageSpend: number
  lastDate: string
  /** Mean days between visits; null until there are at least two. */
  averageIntervalDays: number | null
  /** Projected next purchase, from the average interval. */
  nextDueDate: string | null
  /** Days until due; negative means overdue. */
  daysUntilDue: number | null
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000)
}

function addDays(iso: string, days: number): string {
  const date = new Date(Date.parse(iso) + days * 86_400_000)
  return date.toISOString().slice(0, 10)
}

/**
 * Merchants bought from more than once, most-spent first.
 *
 * `onlyPersonal` limits this to household categories, which is where "am I
 * overpaying / is this on sale" is a useful question — business spending is
 * rarely discretionary in the same way.
 */
export function repeatPurchases(
  entries: Entry[],
  options: { onlyPersonal?: boolean; today?: string } = {},
): RepeatPurchase[] {
  const today = options.today ?? new Date().toISOString().slice(0, 10)
  const groups = new Map<string, Entry[]>()

  for (const entry of entries) {
    if (entry.kind !== 'expense') continue
    const category = CATEGORY_BY_ID.get(entry.categoryId)
    if (options.onlyPersonal && category?.scope !== 'personal') continue
    const key = merchantKey(entry.merchant)
    if (!key) continue
    const bucket = groups.get(key) ?? []
    bucket.push(entry)
    groups.set(key, bucket)
  }

  const result: RepeatPurchase[] = []

  for (const [key, group] of groups) {
    if (group.length < 2) continue
    group.sort((a, b) => a.date.localeCompare(b.date))

    const dates = [...new Set(group.map((entry) => entry.date))]
    let averageIntervalDays: number | null = null
    if (dates.length >= 2) {
      const gaps: number[] = []
      for (let i = 1; i < dates.length; i += 1) gaps.push(daysBetween(dates[i - 1], dates[i]))
      const sum = gaps.reduce((a, b) => a + b, 0)
      averageIntervalDays = Math.max(1, Math.round(sum / gaps.length))
    }

    const totalSpent = group.reduce((sum, entry) => sum + entry.total, 0)
    const lastDate = group[group.length - 1].date
    const nextDueDate = averageIntervalDays ? addDays(lastDate, averageIntervalDays) : null

    result.push({
      key,
      merchant: group[group.length - 1].merchant,
      categoryId: group[group.length - 1].categoryId,
      visits: group.length,
      totalSpent,
      averageSpend: Math.round(totalSpent / group.length),
      lastDate,
      averageIntervalDays,
      nextDueDate,
      daysUntilDue: nextDueDate ? daysBetween(today, nextDueDate) : null,
    })
  }

  return result.sort((a, b) => b.totalSpent - a.totalSpent)
}

export interface Suggestion {
  id: string
  icon: string
  title: string
  detail: string
  /** Set when there is a sensible search to run for this suggestion. */
  searchFor?: string
  tone: 'info' | 'save' | 'warn'
}

/**
 * Observations worth acting on, derived entirely from the ledger.
 *
 * Every one of these is arithmetic over what the user already recorded — no
 * model, no prediction, nothing fetched. Each says what it is based on so the
 * user can judge it rather than take it on faith.
 */
export function buildSuggestions(
  entries: Entry[],
  options: { today?: string } = {},
): Suggestion[] {
  const today = options.today ?? new Date().toISOString().slice(0, 10)
  const out: Suggestion[] = []
  const expenses = entries.filter((entry) => entry.kind === 'expense')
  if (!expenses.length) return out

  const personal = expenses.filter(
    (entry) => CATEGORY_BY_ID.get(entry.categoryId)?.scope === 'personal',
  )
  const spendIn = (list: Entry[]) => list.reduce((sum, entry) => sum + entry.total, 0)

  // Which shops are due again, so a flyer check is timely rather than idle.
  for (const repeat of repeatPurchases(expenses, { onlyPersonal: true, today }).slice(0, 3)) {
    if (repeat.daysUntilDue === null || repeat.daysUntilDue > 10) continue
    out.push({
      id: `due-${repeat.key}`,
      icon: '🛒',
      tone: 'save',
      title: `${repeat.merchant} is about due`,
      detail:
        repeat.daysUntilDue < 0
          ? `You normally go every ${repeat.averageIntervalDays} days and it's been longer. Average spend ${(repeat.averageSpend / 100).toFixed(2)}.`
          : `Roughly every ${repeat.averageIntervalDays} days, so likely within ${repeat.daysUntilDue} days. Worth checking the flyer first.`,
      searchFor: repeat.merchant,
    })
  }

  // Same category, very different prices - the clearest saving signal there is.
  const byCategoryMerchant = new Map<string, Map<string, { total: number; count: number }>>()
  for (const entry of personal) {
    const key = merchantKey(entry.merchant)
    if (!key) continue
    const inner = byCategoryMerchant.get(entry.categoryId) ?? new Map()
    const stat = inner.get(key) ?? { total: 0, count: 0 }
    stat.total += entry.total
    stat.count += 1
    inner.set(key, stat)
    byCategoryMerchant.set(entry.categoryId, inner)
  }
  for (const [categoryId, merchants] of byCategoryMerchant) {
    const averages = [...merchants.entries()]
      .filter(([, stat]) => stat.count >= 2)
      .map(([key, stat]) => ({ key, average: stat.total / stat.count }))
      .sort((a, b) => a.average - b.average)
    if (averages.length < 2) continue
    const cheapest = averages[0]
    const dearest = averages[averages.length - 1]
    // Only worth mentioning past a real gap; small differences are basket size.
    if (dearest.average < cheapest.average * 1.35) continue
    out.push({
      id: `compare-${categoryId}`,
      icon: '💲',
      tone: 'save',
      title: `You pay more at ${dearest.key} than ${cheapest.key}`,
      detail: `For ${CATEGORY_BY_ID.get(categoryId)?.label ?? 'this category'}, ${(dearest.average / 100).toFixed(2)} a visit on average versus ${(cheapest.average / 100).toFixed(2)}. Basket sizes differ, so treat it as a prompt rather than a verdict.`,
      searchFor: dearest.key,
    })
  }

  // Recurring subscriptions quietly add up.
  const subs = personal.filter((entry) => entry.categoryId === 'leisure-streaming')
  if (subs.length >= 2) {
    const monthly = Math.round(spendIn(subs) / Math.max(1, new Set(subs.map((e) => e.date.slice(0, 7))).size))
    out.push({
      id: 'subs',
      icon: '📺',
      tone: 'info',
      title: 'Subscriptions are running about ' + (monthly / 100).toFixed(2) + ' a month',
      detail: `Across ${new Set(subs.map((entry) => merchantKey(entry.merchant))).size} services. Worth a look for ones nobody is using.`,
    })
  }

  // Eating out versus groceries, the classic household lever.
  const dining = personal.filter((entry) => ['dining', 'meals'].includes(entry.categoryId))
  const grocery = personal.filter((entry) => entry.categoryId.startsWith('grocer'))
  if (dining.length >= 3 && grocery.length >= 1) {
    const diningTotal = spendIn(dining)
    const groceryTotal = spendIn(grocery)
    if (diningTotal > groceryTotal * 0.5) {
      out.push({
        id: 'dining',
        icon: '🍕',
        tone: 'info',
        title: 'Eating out is a big share of food spending',
        detail: `${(diningTotal / 100).toFixed(2)} dining out against ${(groceryTotal / 100).toFixed(2)} on groceries over the same period.`,
      })
    }
  }

  // Housekeeping: things that will bite at tax time.
  const unfiled = expenses.filter((entry) => entry.categoryId === 'uncategorized')
  if (unfiled.length) {
    out.push({
      id: 'uncategorized',
      icon: '❓',
      tone: 'warn',
      title: `${unfiled.length} ${unfiled.length === 1 ? 'entry has' : 'entries have'} no category`,
      detail: 'They are counted in totals but not in any category breakdown. The Needs review filter on Entries lists them.',
    })
  }

  const noReceipt = expenses.filter(
    (entry) =>
      !entry.receiptId &&
      entry.total >= 5000 &&
      CATEGORY_BY_ID.get(entry.categoryId)?.scope !== 'personal',
  )
  if (noReceipt.length >= 3) {
    out.push({
      id: 'receipts',
      icon: '🧾',
      tone: 'warn',
      title: `${noReceipt.length} business expenses over $50 have no receipt`,
      detail: 'CRA can ask for proof of a claimed expense. Photos can be added to an entry any time.',
    })
  }

  return out
}

/**
 * A ready-made web search for what is on sale at a merchant.
 *
 * The app builds the query and opens it in the browser; it never fetches
 * anything itself, so nothing about the user's spending is transmitted by the
 * app. The search engine sees only the words in the query, and only because the
 * user chose to open it.
 */
export function dealSearchUrl(merchant: string, kind: 'flyer' | 'price' = 'flyer'): string {
  const name = merchant.replace(/\s+/g, ' ').trim().slice(0, 60)
  const query =
    kind === 'flyer'
      ? `${name} flyer deals this week Canada`
      : `${name} price comparison Canada`
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`
}

/** Flipp aggregates Canadian grocery and household flyers by postal code. */
export function flyerSearchUrl(merchant: string): string {
  return `https://flipp.com/en-ca/search?q=${encodeURIComponent(merchant.trim().slice(0, 60))}`
}
