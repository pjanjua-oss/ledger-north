import { useMemo, useState } from 'react'
import {
  CATEGORIES,
  CATEGORY_BY_ID,
  CATEGORY_GROUPS,
  categoryPath,
  childrenOf,
  searchCategories,
  topLevelIn,
} from '../domain/categories'
import { useStore } from '../data/storeContext'
import type { Category } from '../domain/types'

interface Props {
  value: string
  onChange: (id: string) => void
  /** Categories to float to the top - usually the user's most-used ones. */
  recent?: string[]
}

export function CategoryPicker({ value, onChange, recent = [] }: Props) {
  const { settings, updateSettings } = useStore()
  const [expanded, setExpanded] = useState(false)
  const [query, setQuery] = useState('')
  const [openParent, setOpenParent] = useState<string | null>(null)

  const favourites = settings.favoriteCategories ?? []

  function toggleFavourite(id: string) {
    const next = favourites.includes(id)
      ? favourites.filter((item) => item !== id)
      : [...favourites, id]
    void updateSettings({ favoriteCategories: next })
  }

  /** Collapsed view: favourites first, then whatever the user actually uses. */
  const quick = useMemo(() => {
    const ids: string[] = []
    const push = (id: string) => {
      if (id && !ids.includes(id) && CATEGORY_BY_ID.has(id)) ids.push(id)
    }
    push(value)
    favourites.forEach(push)
    recent.forEach(push)
    for (const category of CATEGORIES) {
      if (ids.length >= 10) break
      if (!category.archived && !category.parentId) push(category.id)
    }
    return ids
      .map((id) => CATEGORY_BY_ID.get(id))
      .filter((item): item is Category => Boolean(item))
      .slice(0, 10)
  }, [value, favourites, recent])

  const results = useMemo(() => searchCategories(query), [query])

  function choose(id: string) {
    onChange(id)
    setExpanded(false)
    setQuery('')
    setOpenParent(null)
  }

  function Row({ category, indent }: { category: Category; indent?: boolean }) {
    const kids = childrenOf(category.id)
    const isOpen = openParent === category.id
    return (
      <div>
        <div className="cat-row" style={indent ? { paddingLeft: 22 } : undefined}>
          <button
            type="button"
            className="cat-pick"
            aria-pressed={category.id === value}
            onClick={() => choose(category.id)}
          >
            <span className="cat-emoji">{category.emoji}</span>
            <span className="cat-label">{category.label}</span>
            {category.scope === 'personal' && <span className="pill">home</span>}
          </button>
          <button
            type="button"
            className={`cat-star${favourites.includes(category.id) ? ' on' : ''}`}
            onClick={() => toggleFavourite(category.id)}
            aria-label={
              favourites.includes(category.id)
                ? `Remove ${category.label} from favourites`
                : `Add ${category.label} to favourites`
            }
          >
            {favourites.includes(category.id) ? '★' : '☆'}
          </button>
          {kids.length > 0 && (
            <button
              type="button"
              className="cat-expand"
              onClick={() => setOpenParent(isOpen ? null : category.id)}
              aria-label={`${isOpen ? 'Hide' : 'Show'} ${category.label} subcategories`}
            >
              {isOpen ? '⌃' : '⌄'}
            </button>
          )}
        </div>
        {isOpen &&
          kids.map((child) => <Row key={child.id} category={child} indent />)}
      </div>
    )
  }

  if (expanded) {
    return (
      <div>
        <input
          type="search"
          placeholder="Search categories"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          style={{ marginBottom: 12 }}
        />

        {query ? (
          results.length === 0 ? (
            <p className="tiny muted">Nothing matches "{query}".</p>
          ) : (
            results.map((category) => (
              <div className="cat-row" key={category.id}>
                <button type="button" className="cat-pick" onClick={() => choose(category.id)}>
                  <span className="cat-emoji">{category.emoji}</span>
                  <span className="cat-label">{categoryPath(category.id)}</span>
                </button>
                <button
                  type="button"
                  className={`cat-star${favourites.includes(category.id) ? ' on' : ''}`}
                  onClick={() => toggleFavourite(category.id)}
                  aria-label="Toggle favourite"
                >
                  {favourites.includes(category.id) ? '★' : '☆'}
                </button>
              </div>
            ))
          )
        ) : (
          <>
            {favourites.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <div className="section-title">★ Favourites</div>
                {favourites
                  .map((id) => CATEGORY_BY_ID.get(id))
                  .filter((item): item is Category => Boolean(item))
                  .map((category) => (
                    <div className="cat-row" key={category.id}>
                      <button
                        type="button"
                        className="cat-pick"
                        aria-pressed={category.id === value}
                        onClick={() => choose(category.id)}
                      >
                        <span className="cat-emoji">{category.emoji}</span>
                        <span className="cat-label">{categoryPath(category.id)}</span>
                      </button>
                      <button
                        type="button"
                        className="cat-star on"
                        onClick={() => toggleFavourite(category.id)}
                        aria-label="Remove from favourites"
                      >
                        ★
                      </button>
                    </div>
                  ))}
              </div>
            )}

            {CATEGORY_GROUPS.map((group) => {
              const items = topLevelIn(group)
              if (!items.length) return null
              return (
                <div key={group} style={{ marginBottom: 14 }}>
                  <div className="section-title">
                    {group === 'Household' ? 'Household · personal, not deductible' : group}
                  </div>
                  {items.map((category) => (
                    <Row key={category.id} category={category} />
                  ))}
                </div>
              )
            })}
          </>
        )}

        <button type="button" className="btn ghost block" onClick={() => setExpanded(false)}>
          Close
        </button>
      </div>
    )
  }

  return (
    <div className="chips">
      {quick.map((category) => (
        <button
          key={category.id}
          type="button"
          className="chip"
          aria-pressed={category.id === value}
          onClick={() => onChange(category.id)}
        >
          {favourites.includes(category.id) ? '★ ' : ''}
          {category.emoji} {category.label}
        </button>
      ))}
      <button type="button" className="chip" onClick={() => setExpanded(true)}>
        ⋯ All categories
      </button>
    </div>
  )
}
