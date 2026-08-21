import { useMemo, useState } from 'react'
import { useStore } from '../data/storeContext'
import { categoryEmoji, categoryPath } from '../domain/categories'
import { buildSuggestions, dealSearchUrl, flyerSearchUrl, repeatPurchases } from '../domain/insights'
import { money, todayISO } from '../domain/money'

interface Props {
  onBack: () => void
  onOpenNutrition: () => void
}

export function DealsScreen({ onBack, onOpenNutrition }: Props) {
  const { entries } = useStore()
  const [householdOnly, setHouseholdOnly] = useState(true)

  const repeats = useMemo(
    () => repeatPurchases(entries, { onlyPersonal: householdOnly, today: todayISO() }),
    [entries, householdOnly],
  )

  const suggestions = useMemo(
    () => buildSuggestions(entries, { today: todayISO() }),
    [entries],
  )

  return (
    <div className="screen">
      <div className="card">
        <h2>What you buy again and again</h2>
        <p className="tiny muted" style={{ marginTop: 0 }}>
          Worked out from your own entries on this phone. Tap a shop to search this week's
          flyers and prices — the app builds the search and opens it, but never sends your
          spending anywhere.
        </p>
        <label className="spread">
          <span className="tiny muted">Household shopping only</span>
          <input
            type="checkbox"
            checked={householdOnly}
            onChange={(event) => setHouseholdOnly(event.target.checked)}
          />
        </label>
      </div>

      {suggestions.length > 0 && (
        <div className="card">
          <h2>Suggestions</h2>
          {suggestions.map((item) => (
            <div className={`suggestion ${item.tone}`} key={item.id}>
              <span className="suggestion-icon">{item.icon}</span>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="suggestion-title">{item.title}</div>
                <div className="tiny muted">{item.detail}</div>
                {item.searchFor && (
                  <div className="chips" style={{ marginTop: 8 }}>
                    <button
                      type="button"
                      className="chip"
                      onClick={() => window.open(flyerSearchUrl(item.searchFor!), '_blank')}
                    >
                      🏷️ Check the flyer
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          <p className="tiny muted" style={{ marginBottom: 0, marginTop: 10 }}>
            All worked out from your own entries on this phone — arithmetic, not a prediction,
            and nothing is sent anywhere to produce it.
          </p>
        </div>
      )}

      {repeats.length === 0 ? (
        <div className="empty">
          <div className="big">🛒</div>
          <p>
            Nothing repeats yet. Once you've recorded the same shop twice, its pattern shows up
            here.
          </p>
        </div>
      ) : (
        <div className="daygroup">
          <h3>
            <span>Repeat purchases</span>
            <span>{repeats.length}</span>
          </h3>
          {repeats.map((item) => (
            <div key={item.key} style={{ padding: '12px 15px', borderBottom: '1px solid var(--line-soft)' }}>
              <div className="spread" style={{ marginBottom: 6 }}>
                <span style={{ minWidth: 0 }}>
                  <span className="name" style={{ display: 'block' }}>
                    {categoryEmoji(item.categoryId)} {item.merchant}
                  </span>
                  <span className="meta" style={{ display: 'block' }}>
                    {categoryPath(item.categoryId)} · {item.visits} times ·{' '}
                    {item.averageIntervalDays ? `every ~${item.averageIntervalDays} days` : 'irregular'}
                  </span>
                </span>
                <span className="amt" style={{ textAlign: 'right' }}>
                  {money(item.averageSpend)}
                  <small>avg · {money(item.totalSpent)} total</small>
                </span>
              </div>
              <div className="chips">
                <button
                  type="button"
                  className="chip"
                  onClick={() => window.open(flyerSearchUrl(item.merchant), '_blank')}
                >
                  🏷️ This week's flyer
                </button>
                <button
                  type="button"
                  className="chip"
                  onClick={() => window.open(dealSearchUrl(item.merchant, 'flyer'), '_blank')}
                >
                  🔍 Search deals
                </button>
                <button
                  type="button"
                  className="chip"
                  onClick={() => window.open(dealSearchUrl(item.merchant, 'price'), '_blank')}
                >
                  💲 Compare prices
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <h2>Nutrition guide</h2>
        <p className="tiny muted" style={{ marginTop: 0 }}>
          The plate method, how to read a Nutrition Facts label, and a per-product lookup.
          General information — not advice about your own health.
        </p>
        <button type="button" className="btn block" onClick={onOpenNutrition}>
          🥦 Open the nutrition guide
        </button>
      </div>

      <div className="card">
        <h2>What this does and doesn't do</h2>
        <p className="tiny muted" style={{ marginTop: 0 }}>
          It reads the buying pattern already in your ledger and opens a search you choose to
          run. It does <b>not</b> watch prices for you or fetch live flyer data — a browser
          can't read other websites directly, so that would need a server, and your shopping
          history would have to leave this phone to reach it.
        </p>
      </div>

      <button type="button" className="btn ghost block" onClick={onBack}>
        Back to reports
      </button>
    </div>
  )
}
