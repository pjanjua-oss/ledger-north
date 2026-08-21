import { useMemo, useState } from 'react'
import { useStore } from '../data/storeContext'
import { CATEGORIES, categoryEmoji, categoryLabel } from '../domain/categories'
import { formatDateShort, money } from '../domain/money'
import type { Entry } from '../domain/types'

interface Props {
  onOpen: (entry: Entry) => void
}

type Filter = 'all' | 'needs-review' | 'unreimbursed' | 'billable' | 'receipts'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'needs-review', label: 'Needs review' },
  { id: 'unreimbursed', label: 'Unreimbursed' },
  { id: 'billable', label: 'Billable' },
  { id: 'receipts', label: 'With receipt' },
]

export function ListScreen({ onOpen }: Props) {
  const { entries } = useStore()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('')

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return entries.filter((entry) => {
      if (needle) {
        const haystack = `${entry.merchant} ${entry.note} ${categoryLabel(entry.categoryId)}`.toLowerCase()
        if (!haystack.includes(needle)) return false
      }
      if (categoryFilter && entry.categoryId !== categoryFilter) return false
      switch (filter) {
        case 'needs-review':
          // Anything the app guessed but the user never confirmed, plus
          // anything that fell through to Uncategorized.
          return entry.categoryId === 'uncategorized' || (entry.categorySource === 'auto' && !entry.receiptId)
        case 'unreimbursed':
          return !entry.reimbursed
        case 'billable':
          return entry.billable
        case 'receipts':
          return Boolean(entry.receiptId)
        default:
          return true
      }
    })
  }, [entries, query, filter, categoryFilter])

  const grouped = useMemo(() => {
    const map = new Map<string, Entry[]>()
    for (const entry of filtered) {
      const bucket = map.get(entry.date) ?? []
      bucket.push(entry)
      map.set(entry.date, bucket)
    }
    return [...map.entries()]
  }, [filtered])

  const usedCategories = useMemo(() => {
    const ids = new Set(entries.map((entry) => entry.categoryId))
    return CATEGORIES.filter((category) => ids.has(category.id))
  }, [entries])

  const filteredTotal = filtered.reduce((sum, entry) => sum + entry.total, 0)

  return (
    <div className="screen">
      <label className="field">
        <input
          type="search"
          placeholder="Search merchant, note or category"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>

      <div className="chips" style={{ marginBottom: 10 }}>
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="chip"
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {usedCategories.length > 1 && (
        <div className="chips" style={{ marginBottom: 12 }}>
          <button
            type="button"
            className="chip"
            aria-pressed={categoryFilter === ''}
            onClick={() => setCategoryFilter('')}
          >
            Every category
          </button>
          {usedCategories.map((category) => (
            <button
              key={category.id}
              type="button"
              className="chip"
              aria-pressed={categoryFilter === category.id}
              onClick={() => setCategoryFilter(categoryFilter === category.id ? '' : category.id)}
            >
              {category.emoji} {category.label}
            </button>
          ))}
        </div>
      )}

      <div className="spread tiny muted" style={{ padding: '0 4px 6px' }}>
        <span>
          {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}
        </span>
        <span>{money(filteredTotal)}</span>
      </div>

      {grouped.length === 0 ? (
        <div className="empty">
          <div className="big">🧾</div>
          <p>
            {entries.length === 0
              ? 'No expenses yet. Tap Add to record your first one.'
              : 'Nothing matches this filter.'}
          </p>
        </div>
      ) : (
        grouped.map(([date, dayEntries]) => (
          <div className="daygroup" key={date}>
            <h3>
              <span>{formatDateShort(date)}</span>
              <span>{money(dayEntries.reduce((sum, entry) => sum + entry.total, 0))}</span>
            </h3>
            {dayEntries.map((entry) => (
              <button type="button" className="entry" key={entry.id} onClick={() => onOpen(entry)}>
                <span className="icon">{categoryEmoji(entry.categoryId)}</span>
                <span className="body">
                  <span className="name">{entry.merchant || categoryLabel(entry.categoryId)}</span>
                  <span className="meta">
                    {categoryLabel(entry.categoryId)}
                    {entry.categorySource === 'auto' && entry.categoryId !== 'uncategorized' ? ' · auto' : ''}
                    {entry.receiptId ? ' · 📎' : ''}
                    {entry.billable ? ' · billable' : ''}
                    {!entry.reimbursed && entry.kind === 'expense' ? ' · unreimbursed' : ''}
                  </span>
                </span>
                <span className="amt">
                  {money(entry.total)}
                  {entry.taxRecoverable > 0 && <small>{money(entry.taxRecoverable)} tax</small>}
                </span>
              </button>
            ))}
          </div>
        ))
      )}
    </div>
  )
}
