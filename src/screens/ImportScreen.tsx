import { useMemo, useRef, useState } from 'react'
import { CategoryPicker } from '../components/CategoryPicker'
import { useStore } from '../data/storeContext'
import { categoryEmoji, categoryLabel } from '../domain/categories'
import { parseCsv } from '../domain/import/csv'
import { buildCandidates, candidateToEntry, summarizeCandidates } from '../domain/import/prepare'
import type { ImportCandidate, ParseResult } from '../domain/import/types'
import { formatDateShort, money } from '../domain/money'
import { TAX_PROFILES } from '../domain/tax'

interface Props {
  onToast: (message: string) => void
  onDone: () => void
}

type Stage = 'pick' | 'working' | 'review'

export function ImportScreen({ onToast, onDone }: Props) {
  const { entries, learned, settings, importEntries } = useStore()

  const [stage, setStage] = useState<Stage>('pick')
  const [fileName, setFileName] = useState('')
  /** Kept so the day/month reading can be flipped without re-picking the file. */
  const [sourceText, setSourceText] = useState('')
  const [result, setResult] = useState<ParseResult | null>(null)
  const [candidates, setCandidates] = useState<ImportCandidate[]>([])
  const [editing, setEditing] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [showSkipped, setShowSkipped] = useState(false)

  const [province, setProvince] = useState(settings.province)
  const [taxIncluded, setTaxIncluded] = useState(true)
  const [applyTax, setApplyTax] = useState(settings.gstRegistrant)

  /** Merchants the user re-categorized here, which is what we learn from. */
  const [taught, setTaught] = useState<Record<string, string>>({})

  const fileInput = useRef<HTMLInputElement>(null)

  const summary = useMemo(() => summarizeCandidates(candidates), [candidates])

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setStage('working')
    setError('')
    setFileName(file.name)

    try {
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
      let parsed: ParseResult
      if (isPdf) {
        // Loaded on demand: pdf.js is large, and most imports are CSV.
        parsed = await (await import('../domain/import/pdf')).parsePdf(file)
        setSourceText('')
      } else {
        const text = await file.text()
        setSourceText(text)
        parsed = parseCsv(text)
      }

      setResult(parsed)
      setCandidates(buildCandidates(parsed.transactions, entries, learned))
      setTaught({})
      setStage('review')
    } catch (caught) {
      setError((caught as Error).message || 'That file could not be read.')
      setStage('pick')
    }
  }

  /** Re-read the file with the other day/month convention. */
  function flipDateOrder() {
    if (!sourceText || !result?.layout) return
    const reparsed = parseCsv(sourceText, { dayFirst: !result.layout.dayFirst })
    setResult(reparsed)
    setCandidates(buildCandidates(reparsed.transactions, entries, learned))
  }

  function toggle(id: string) {
    setCandidates((current) =>
      current.map((item) => (item.id === id ? { ...item, selected: !item.selected } : item)),
    )
  }

  function setAll(selected: boolean) {
    setCandidates((current) =>
      current.map((item) => ({
        ...item,
        // Never bulk-select a duplicate or a deposit; those need a deliberate tap.
        selected: selected ? item.raw.amount > 0 && !item.duplicateOf : false,
      })),
    )
  }

  function recategorize(id: string, categoryId: string) {
    setEditing(null)
    setCandidates((current) =>
      current.map((item) => {
        if (item.id !== id) return item
        setTaught((prior) => ({ ...prior, [item.raw.description]: categoryId }))
        return { ...item, categoryId, confidence: 1, reason: 'You set this' }
      }),
    )
  }

  async function commit() {
    const chosen = candidates.filter((item) => item.selected)
    if (!chosen.length) return

    const newEntries = chosen.map((candidate) =>
      candidateToEntry(candidate, { settings, province, taxIncluded, applyTax }),
    )
    const lessons = Object.entries(taught).map(([merchant, categoryId]) => ({ merchant, categoryId }))

    await importEntries(newEntries, lessons)
    onToast(`Imported ${newEntries.length} ${newEntries.length === 1 ? 'entry' : 'entries'}`)
    setStage('pick')
    setCandidates([])
    setResult(null)
    onDone()
  }

  if (stage === 'working') {
    return (
      <div className="screen">
        <div className="empty">
          <div className="big">⏳</div>
          <p>Reading {fileName}…</p>
        </div>
      </div>
    )
  }

  if (stage === 'pick') {
    return (
      <div className="screen">
        <input
          ref={fileInput}
          type="file"
          accept=".csv,text/csv,text/plain,.pdf,application/pdf"
          onChange={handleFile}
          style={{ display: 'none' }}
        />

        <div className="card">
          <h2>Import a statement</h2>
          <p className="tiny muted" style={{ marginTop: 0 }}>
            Pick a CSV or PDF from your bank or credit card. Every transaction is categorized
            automatically, and you review the list before anything is added.
          </p>
          <button type="button" className="btn primary block" onClick={() => fileInput.current?.click()}>
            Choose a file
          </button>
          {error && (
            <p className="tiny" style={{ color: 'var(--bad)', marginBottom: 0 }}>
              {error}
            </p>
          )}
        </div>

        <div className="card">
          <h2>What works best</h2>
          <p className="tiny muted" style={{ marginTop: 0 }}>
            <b>CSV is exact.</b> Every Canadian bank offers one — look for "Download
            transactions" in online banking. Column layouts differ between banks, and the
            importer works them out from the file itself.
          </p>
          <p className="tiny muted" style={{ marginBottom: 0 }}>
            <b>PDF is best-effort.</b> A PDF has no table structure, so rows are reconstructed
            from the text and its position on the page. Ordinary statement layouts read
            correctly; unusual ones may not, and a scanned statement has no text to read at
            all. Check the amounts before importing.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="screen">
      <div className="card">
        <div className="spread" style={{ marginBottom: 10 }}>
          <h2 style={{ margin: 0 }}>{fileName}</h2>
          <button type="button" className="chip" onClick={() => setStage('pick')}>
            Change file
          </button>
        </div>
        {result?.notes.map((note) => (
          <p className="tiny muted" style={{ margin: '0 0 6px' }} key={note}>
            {note}
          </p>
        ))}
        {result?.layout && sourceText && (
          <button type="button" className="chip" style={{ marginTop: 4 }} onClick={flipDateOrder}>
            Read dates as {result.layout.dayFirst ? 'month/day' : 'day/month'} instead
          </button>
        )}
        {result?.skipped.length ? (
          <>
            <button
              type="button"
              className="chip"
              style={{ marginTop: 6 }}
              onClick={() => setShowSkipped((value) => !value)}
            >
              {showSkipped ? 'Hide' : 'Show'} {result.skipped.length} unreadable row
              {result.skipped.length === 1 ? '' : 's'}
            </button>
            {showSkipped && (
              <div style={{ marginTop: 10 }}>
                {result.skipped.slice(0, 40).map((row, index) => (
                  <p className="tiny muted" key={index} style={{ margin: '0 0 4px' }}>
                    {row.reason}: <span style={{ opacity: 0.75 }}>{row.line.slice(0, 90)}</span>
                  </p>
                ))}
              </div>
            )}
          </>
        ) : null}
      </div>

      {candidates.length === 0 ? (
        <div className="empty">
          <div className="big">🤔</div>
          <p>No transactions were found in this file.</p>
        </div>
      ) : (
        <>
          <div className="stats">
            <div className="stat">
              <div className="k">Selected</div>
              <div className="v">
                {summary.selected}
                <span className="muted" style={{ fontSize: 15, fontWeight: 500 }}>
                  {' '}
                  / {summary.total}
                </span>
              </div>
            </div>
            <div className="stat">
              <div className="k">Total</div>
              <div className="v sm">{money(summary.amount)}</div>
            </div>
          </div>

          {(summary.duplicates > 0 || summary.credits > 0 || summary.uncategorized > 0) && (
            <div className="card">
              {summary.duplicates > 0 && (
                <p className="tiny muted" style={{ margin: '0 0 6px' }}>
                  <span className="pill warn">{summary.duplicates} duplicate</span> already in your
                  ledger, left unselected.
                </p>
              )}
              {summary.credits > 0 && (
                <p className="tiny muted" style={{ margin: '0 0 6px' }}>
                  <span className="pill">{summary.credits} deposit</span> or refund — money in, not
                  an expense, so unselected.
                </p>
              )}
              {summary.uncategorized > 0 && (
                <p className="tiny muted" style={{ margin: 0 }}>
                  <span className="pill warn">{summary.uncategorized} uncategorized</span> — import
                  them and fix later from the Needs review filter, or set them here.
                </p>
              )}
            </div>
          )}

          <div className="card">
            <h2>Tax treatment for this import</h2>
            <div className="row" style={{ marginBottom: 12 }}>
              <label className="field" style={{ marginBottom: 0 }}>
                <span>Province</span>
                <select value={province} onChange={(event) => setProvince(event.target.value)}>
                  {TAX_PROFILES.map((profile) => (
                    <option key={profile.code} value={profile.code}>
                      {profile.code} · {(profile.gstHst * 100).toFixed(0)}%
                    </option>
                  ))}
                </select>
              </label>
              <label className="field" style={{ marginBottom: 0 }}>
                <span>Amounts are</span>
                <select
                  value={taxIncluded ? 'included' : 'excluded'}
                  onChange={(event) => setTaxIncluded(event.target.value === 'included')}
                >
                  <option value="included">Tax included</option>
                  <option value="excluded">Before tax</option>
                </select>
              </label>
            </div>
            <label className="spread">
              <span className="tiny muted">
                Split out GST/HST on these
                <span style={{ display: 'block' }}>
                  Turn off for a card whose purchases carry no recoverable tax.
                </span>
              </span>
              <input
                type="checkbox"
                checked={applyTax}
                onChange={(event) => setApplyTax(event.target.checked)}
              />
            </label>
          </div>

          <div className="chips" style={{ marginBottom: 12 }}>
            <button type="button" className="chip" onClick={() => setAll(true)}>
              Select all expenses
            </button>
            <button type="button" className="chip" onClick={() => setAll(false)}>
              Select none
            </button>
          </div>

          <div className="daygroup">
            <h3>
              <span>Transactions</span>
              <span>{candidates.length}</span>
            </h3>
            {candidates.map((candidate) => (
              <div key={candidate.id}>
                <div className="entry" style={{ cursor: 'default' }}>
                  <input
                    type="checkbox"
                    checked={candidate.selected}
                    onChange={() => toggle(candidate.id)}
                    style={{ width: 44, height: 27 }}
                    aria-label={`Import ${candidate.raw.description}`}
                  />
                  <span className="body">
                    <span className="name">{candidate.raw.description}</span>
                    <span className="meta">
                      {formatDateShort(candidate.raw.date)} ·{' '}
                      <button
                        type="button"
                        onClick={() =>
                          setEditing(editing === candidate.id ? null : candidate.id)
                        }
                        style={{
                          border: 0,
                          background: 'none',
                          padding: 0,
                          font: 'inherit',
                          color: 'var(--accent)',
                          cursor: 'pointer',
                        }}
                      >
                        {categoryEmoji(candidate.categoryId)} {categoryLabel(candidate.categoryId)}
                      </button>
                      {candidate.confidence > 0 && candidate.confidence < 1
                        ? ` · ${Math.round(candidate.confidence * 100)}%`
                        : ''}
                    </span>
                    {candidate.duplicateOf && (
                      <span className="pill warn" style={{ marginTop: 4 }}>
                        already recorded
                      </span>
                    )}
                    {candidate.raw.amount < 0 && (
                      <span className="pill" style={{ marginTop: 4 }}>
                        money in
                      </span>
                    )}
                    {candidate.raw.warning && (
                      <span className="pill warn" style={{ marginTop: 4 }}>
                        {candidate.raw.warning}
                      </span>
                    )}
                  </span>
                  <span className="amt">{money(Math.abs(candidate.raw.amount))}</span>
                </div>
                {editing === candidate.id && (
                  <div style={{ padding: '0 15px 14px' }}>
                    <CategoryPicker
                      value={candidate.categoryId}
                      onChange={(id) => recategorize(candidate.id, id)}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            className="btn primary block"
            disabled={summary.selected === 0}
            onClick={commit}
          >
            {summary.selected === 0
              ? 'Nothing selected'
              : `Import ${summary.selected} · ${money(summary.amount)}`}
          </button>
        </>
      )}
    </div>
  )
}
