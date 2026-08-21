import { CATEGORY_BY_ID, categoryLabel } from './categories'
import type { Entry } from './types'

export interface DateRange {
  from: string
  to: string
}

export function inRange(entry: Entry, range: DateRange): boolean {
  return entry.date >= range.from && entry.date <= range.to
}

export interface CategoryTotal {
  categoryId: string
  label: string
  emoji: string
  count: number
  total: number
  net: number
  taxRecoverable: number
  deductible: number
}

export interface ReportTotals {
  count: number
  total: number
  net: number
  taxRecoverable: number
  taxOther: number
  deductible: number
  billable: number
  unreimbursed: number
  km: number
  byCategory: CategoryTotal[]
  byMonth: { month: string; total: number }[]
}

export function summarize(entries: Entry[]): ReportTotals {
  const byCategory = new Map<string, CategoryTotal>()
  const byMonth = new Map<string, number>()

  const totals: ReportTotals = {
    count: entries.length,
    total: 0,
    net: 0,
    taxRecoverable: 0,
    taxOther: 0,
    deductible: 0,
    billable: 0,
    unreimbursed: 0,
    km: 0,
    byCategory: [],
    byMonth: [],
  }

  for (const entry of entries) {
    const category = CATEGORY_BY_ID.get(entry.categoryId)
    const pct = category?.deductiblePct ?? 100
    // The deductible base is the expense net of recoverable tax; a registrant
    // claims that tax as an ITC instead of expensing it.
    const base = entry.net + entry.taxOther
    const deductible = Math.round((base * pct) / 100)

    totals.total += entry.total
    totals.net += entry.net
    totals.taxRecoverable += entry.taxRecoverable
    totals.taxOther += entry.taxOther
    totals.deductible += deductible
    if (entry.billable) totals.billable += entry.total
    if (!entry.reimbursed) totals.unreimbursed += entry.total
    totals.km += entry.mileage?.km ?? 0

    const bucket = byCategory.get(entry.categoryId) ?? {
      categoryId: entry.categoryId,
      label: categoryLabel(entry.categoryId),
      emoji: category?.emoji ?? '❓',
      count: 0,
      total: 0,
      net: 0,
      taxRecoverable: 0,
      deductible: 0,
    }
    bucket.count += 1
    bucket.total += entry.total
    bucket.net += entry.net
    bucket.taxRecoverable += entry.taxRecoverable
    bucket.deductible += deductible
    byCategory.set(entry.categoryId, bucket)

    const month = entry.date.slice(0, 7)
    byMonth.set(month, (byMonth.get(month) ?? 0) + entry.total)
  }

  totals.byCategory = [...byCategory.values()].sort((a, b) => b.total - a.total)
  totals.byMonth = [...byMonth.entries()]
    .map(([month, total]) => ({ month, total }))
    .sort((a, b) => a.month.localeCompare(b.month))

  return totals
}

/** Presets used by the reports screen; all inclusive of both endpoints. */
export function rangePresets(today: string): { id: string; label: string; range: DateRange }[] {
  const year = today.slice(0, 4)
  const month = today.slice(0, 7)
  const [y, m] = month.split('-').map(Number)
  const lastMonthDate = new Date(y, m - 2, 1)
  const lastMonth = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, '0')}`
  const lastDay = (ym: string) => {
    const [yy, mm] = ym.split('-').map(Number)
    return `${ym}-${String(new Date(yy, mm, 0).getDate()).padStart(2, '0')}`
  }
  const quarter = Math.floor((m - 1) / 3)
  const qStartMonth = quarter * 3 + 1
  const qStart = `${year}-${String(qStartMonth).padStart(2, '0')}-01`
  const qEnd = lastDay(`${year}-${String(qStartMonth + 2).padStart(2, '0')}`)

  return [
    { id: 'month', label: 'This month', range: { from: `${month}-01`, to: lastDay(month) } },
    { id: 'last', label: 'Last month', range: { from: `${lastMonth}-01`, to: lastDay(lastMonth) } },
    { id: 'quarter', label: 'This quarter', range: { from: qStart, to: qEnd } },
    { id: 'year', label: 'This year', range: { from: `${year}-01-01`, to: `${year}-12-31` } },
    { id: 'all', label: 'All time', range: { from: '0000-01-01', to: '9999-12-31' } },
  ]
}
