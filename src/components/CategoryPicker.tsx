import { useMemo, useState } from 'react'
import { CATEGORIES } from '../domain/categories'

interface Props {
  value: string
  onChange: (id: string) => void
  /** Categories to float to the top - usually the user's most-used ones. */
  recent?: string[]
}

export function CategoryPicker({ value, onChange, recent = [] }: Props) {
  const [expanded, setExpanded] = useState(false)

  const quick = useMemo(() => {
    const ids = new Set<string>([value, ...recent])
    for (const category of CATEGORIES) {
      if (ids.size >= 8) break
      if (!category.archived) ids.add(category.id)
    }
    return [...ids]
      .map((id) => CATEGORIES.find((category) => category.id === id))
      .filter((category): category is (typeof CATEGORIES)[number] => Boolean(category))
  }, [value, recent])

  if (expanded) {
    const groups = ['Travel', 'Vehicle', 'Operating', 'People', 'Other'] as const
    return (
      <div>
        {groups.map((group) => (
          <div key={group} style={{ marginBottom: 12 }}>
            <div className="section-title">{group}</div>
            <div className="chips">
              {CATEGORIES.filter((category) => category.group === group).map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className="chip"
                  aria-pressed={category.id === value}
                  onClick={() => {
                    onChange(category.id)
                    setExpanded(false)
                  }}
                >
                  {category.emoji} {category.label}
                </button>
              ))}
            </div>
          </div>
        ))}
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
          {category.emoji} {category.label}
        </button>
      ))}
      <button type="button" className="chip" onClick={() => setExpanded(true)}>
        ⋯ All categories
      </button>
    </div>
  )
}
