import { useEffect, useMemo, useState } from 'react'
import { BarChart, DonutChart, colorAt } from '../components/Charts'
import { useStore } from '../data/storeContext'
import { buildPdf, entriesToCsv, prefetchPdfEngine, shareOrDownload } from '../domain/export'
import { money, monthLabel, todayISO } from '../domain/money'
import { inRange, rangePresets, summarize, type DateRange } from '../domain/report'

interface Props {
  onToast: (message: string) => void
  onOpenDeals: () => void
}

export function ReportsScreen({ onToast, onOpenDeals }: Props) {
  const { entries, settings } = useStore()
  const presets = useMemo(() => rangePresets(todayISO()), [])
  const [presetId, setPresetId] = useState('month')
  const [custom, setCustom] = useState<DateRange | null>(null)
  const [busy, setBusy] = useState('')
  // Subcategories fragment a report into many tiny lines; rolling up is the
  // more useful default and the detail is one tap away.
  const [rollUp, setRollUp] = useState(true)

  // Load the PDF engine while the user reads the summary, so the export tap
  // still holds user activation when it reaches the share sheet.
  useEffect(prefetchPdfEngine, [])

  const range = custom ?? presets.find((preset) => preset.id === presetId)!.range
  const scoped = useMemo(() => entries.filter((entry) => inRange(entry, range)), [entries, range])
  const totals = useMemo(() => summarize(scoped, { rollUp }), [scoped, rollUp])
  const maxCategory = totals.byCategory[0]?.total ?? 1

  const rangeLabel = custom
    ? `${range.from} → ${range.to}`
    : presets.find((preset) => preset.id === presetId)!.label

  async function exportCsv() {
    setBusy('csv')
    try {
      const blob = new Blob([entriesToCsv(scoped)], { type: 'text/csv;charset=utf-8' })
      await shareOrDownload(blob, `expenses-${range.from}-to-${range.to}.csv`, 'Expense export')
      onToast(`Exported ${scoped.length} entries to CSV`)
    } finally {
      setBusy('')
    }
  }

  async function exportPdf() {
    setBusy('pdf')
    try {
      const blob = await buildPdf(scoped, range, settings)
      await shareOrDownload(blob, `expense-report-${range.from}-to-${range.to}.pdf`, 'Expense report')
      onToast('Expense report ready')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="screen">
      <div className="chips" style={{ marginBottom: 12 }}>
        {presets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className="chip"
            aria-pressed={!custom && presetId === preset.id}
            onClick={() => {
              setCustom(null)
              setPresetId(preset.id)
            }}
          >
            {preset.label}
          </button>
        ))}
        <button
          type="button"
          className="chip"
          aria-pressed={Boolean(custom)}
          onClick={() => setCustom(custom ? null : { from: `${todayISO().slice(0, 7)}-01`, to: todayISO() })}
        >
          Custom
        </button>
      </div>

      {custom && (
        <div className="card">
          <div className="row">
            <label className="field" style={{ marginBottom: 0 }}>
              <span>From</span>
              <input
                type="date"
                value={custom.from}
                onChange={(event) => setCustom({ ...custom, from: event.target.value })}
              />
            </label>
            <label className="field" style={{ marginBottom: 0 }}>
              <span>To</span>
              <input
                type="date"
                value={custom.to}
                onChange={(event) => setCustom({ ...custom, to: event.target.value })}
              />
            </label>
          </div>
        </div>
      )}

      <div className="stats">
        <div className="stat">
          <div className="k">Total spend</div>
          <div className="v">{money(totals.total)}</div>
        </div>
        <div className="stat">
          <div className="k">Deductible</div>
          <div className="v">{money(totals.deductible)}</div>
        </div>
        <div className="stat">
          <div className="k">GST/HST to claim</div>
          <div className="v sm">{money(totals.taxRecoverable)}</div>
        </div>
        <div className="stat">
          <div className="k">Unreimbursed</div>
          <div className="v sm">{money(totals.unreimbursed)}</div>
        </div>
      </div>

      {totals.personalTotal > 0 && (
        <div className="card">
          <h2>Business vs household</h2>
          <div className="taxgrid">
            <span className="k">Business</span>
            <span className="v">{money(totals.businessTotal)}</span>
            <span className="k">Household (not deductible)</span>
            <span className="v">{money(totals.personalTotal)}</span>
            <span className="k total">Total</span>
            <span className="v total">{money(totals.total)}</span>
          </div>
          <p className="tiny muted" style={{ marginBottom: 0, marginTop: 10 }}>
            Household categories are tracked here for your own budgeting, and are never
            counted as deductible or claimed for GST/HST.
          </p>
        </div>
      )}

      {totals.km > 0 && (
        <div className="card">
          <h2>Mileage</h2>
          <div className="spread">
            <span>{totals.km.toLocaleString('en-CA')} km logged</span>
            <span className="muted">{rangeLabel}</span>
          </div>
          {totals.km > settings.mileageTierThresholdKm && (
            <p className="tiny muted" style={{ marginBottom: 0 }}>
              Past {settings.mileageTierThresholdKm.toLocaleString('en-CA')} km — CRA's lower
              per-km rate applies to the excess. Adjust the rate in Settings before logging more.
            </p>
          )}
        </div>
      )}

      {totals.byCategory.length > 0 && (
        <div className="card">
          <h2>Where it went · {rangeLabel}</h2>
          <DonutChart
            slices={totals.byCategory.map((row) => ({
              label: row.label,
              value: row.total,
              emoji: row.emoji,
            }))}
            total={totals.total}
            caption={`Spending by category, ${rangeLabel}`}
          />
        </div>
      )}

      {totals.byMonth.length > 1 && (
        <div className="card">
          <h2>Month by month</h2>
          <BarChart
            bars={totals.byMonth.map((row) => ({
              label: monthLabel(row.month).split(' ')[0].slice(0, 3),
              value: row.total,
            }))}
          />
        </div>
      )}

      <div className="card">
        <div className="spread" style={{ marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>By category · {rangeLabel}</h2>
          <button type="button" className="chip" onClick={() => setRollUp((value) => !value)}>
            {rollUp ? 'Show subcategories' : 'Roll up'}
          </button>
        </div>
        {totals.byCategory.length === 0 ? (
          <p className="muted tiny" style={{ margin: 0 }}>
            Nothing recorded in this period.
          </p>
        ) : (
          totals.byCategory.map((row, index) => (
            <div className="bar-row" key={row.categoryId}>
              <div className="spread">
                <span>
                  {row.emoji} {row.label} <span className="muted tiny">({row.count})</span>
                </span>
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>{money(row.total)}</span>
              </div>
              <div className="track">
                <i
                  style={{
                    width: `${Math.max(3, (row.total / maxCategory) * 100)}%`,
                    background: colorAt(index),
                  }}
                />
              </div>
            </div>
          ))
        )}
      </div>


      <div className="card">
        <h2>Shopping insights</h2>
        <p className="tiny muted" style={{ marginTop: 0 }}>
          See what you buy repeatedly, roughly when it's due again, and search this week's
          flyers for those shops.
        </p>
        <button type="button" className="btn block" onClick={onOpenDeals}>
          🛒 What repeats &amp; where it's on sale
        </button>
      </div>

      <div className="card">
        <h2>Export</h2>
        <div className="row">
          <button type="button" className="btn" disabled={!scoped.length || busy !== ''} onClick={exportCsv}>
            {busy === 'csv' ? 'Working…' : '⬇︎ CSV'}
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={!scoped.length || busy !== ''}
            onClick={exportPdf}
          >
            {busy === 'pdf' ? 'Working…' : '📄 PDF report'}
          </button>
        </div>
        <p className="tiny muted" style={{ marginBottom: 0, marginTop: 10 }}>
          {scoped.length} entries in range. On a phone this opens the share sheet so you can email
          the file to your bookkeeper.
        </p>
      </div>
    </div>
  )
}
