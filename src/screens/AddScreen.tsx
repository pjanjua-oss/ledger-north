import { useEffect, useMemo, useState } from 'react'
import { CategoryPicker } from '../components/CategoryPicker'
import { ReceiptField } from '../components/ReceiptField'
import { useStore } from '../data/storeContext'
import { categoryEmoji, categoryLabel } from '../domain/categories'
import { suggestCategory } from '../domain/categorize'
import { decimal, money, parseMoney, parseNumber, todayISO, uid } from '../domain/money'
import { splitTax, taxProfile, TAX_PROFILES } from '../domain/tax'
import { PAYMENT_METHODS, type Entry, type EntryKind, type PaymentMethod } from '../domain/types'

interface Props {
  onSaved: (message: string) => void
}

export function AddScreen({ onSaved }: Props) {
  const { entries, learned, settings, saveEntry } = useStore()

  const [kind, setKind] = useState<EntryKind>('expense')
  const [date, setDate] = useState(todayISO())
  const [merchant, setMerchant] = useState('')
  const [note, setNote] = useState('')
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState('uncategorized')
  const [categoryTouched, setCategoryTouched] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('personal-card')
  const [province, setProvince] = useState(settings.province)
  const [taxable, setTaxable] = useState(true)
  const [enteredAs, setEnteredAs] = useState(settings.taxEnteredAs)
  const [billable, setBillable] = useState(false)
  const [receipt, setReceipt] = useState<Blob | null>(null)
  const [saving, setSaving] = useState(false)

  const [km, setKm] = useState('')
  const [tripFrom, setTripFrom] = useState('')
  const [tripTo, setTripTo] = useState('')
  const [mileageRate, setMileageRate] = useState(decimal(settings.mileageRatePerKm))

  const [days, setDays] = useState('1')
  const [perDiemRate, setPerDiemRate] = useState(decimal(settings.perDiemRate))

  // Settings load asynchronously; adopt them until the user overrides.
  useEffect(() => setProvince(settings.province), [settings.province])
  useEffect(() => setEnteredAs(settings.taxEnteredAs), [settings.taxEnteredAs])
  useEffect(() => setMileageRate(decimal(settings.mileageRatePerKm)), [settings.mileageRatePerKm])
  useEffect(() => setPerDiemRate(decimal(settings.perDiemRate)), [settings.perDiemRate])

  const suggestion = useMemo(
    () => suggestCategory(merchant, note, learned),
    [merchant, note, learned],
  )

  // Auto-categorization: follow the suggestion until the user picks for
  // themselves, then get out of the way for the rest of this entry.
  useEffect(() => {
    if (kind !== 'expense' || !settings.autoCategorize || categoryTouched) return
    setCategoryId(suggestion.categoryId)
  }, [suggestion, categoryTouched, settings.autoCategorize, kind])

  useEffect(() => {
    if (kind === 'mileage') setCategoryId('mileage')
    if (kind === 'perdiem') setCategoryId('perdiem')
    if (kind === 'expense' && !categoryTouched) setCategoryId(suggestion.categoryId)
    // Only react to the kind switch itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind])

  const profile = taxProfile(province)

  const computed = useMemo(() => {
    if (kind === 'mileage') {
      const distance = parseNumber(km)
      const rate = parseMoney(mileageRate)
      const total = Math.round(distance * rate)
      return { total, net: total, taxRecoverable: 0, taxOther: 0 }
    }
    if (kind === 'perdiem') {
      const count = parseNumber(days)
      const rate = parseMoney(perDiemRate)
      const total = Math.round(count * rate)
      return { total, net: total, taxRecoverable: 0, taxOther: 0 }
    }
    return splitTax(parseMoney(amount), profile, enteredAs, taxable && settings.gstRegistrant)
  }, [kind, km, mileageRate, days, perDiemRate, amount, profile, enteredAs, taxable, settings.gstRegistrant])

  const recentCategories = useMemo(() => {
    const counts = new Map<string, number>()
    for (const entry of entries.slice(0, 60)) {
      counts.set(entry.categoryId, (counts.get(entry.categoryId) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id)
  }, [entries])

  function reset() {
    setMerchant('')
    setNote('')
    setAmount('')
    setKm('')
    setTripFrom('')
    setTripTo('')
    setDays('1')
    setCategoryTouched(false)
    setCategoryId('uncategorized')
    setReceipt(null)
    setBillable(false)
    setTaxable(true)
    setDate(todayISO())
  }

  const canSave = computed.total > 0 && (kind !== 'expense' || merchant.trim().length > 0)

  async function handleSave() {
    if (!canSave || saving) return
    setSaving(true)
    try {
      const now = Date.now()
      const label =
        kind === 'mileage'
          ? tripFrom && tripTo
            ? `${tripFrom} → ${tripTo}`
            : merchant.trim() || 'Mileage'
          : kind === 'perdiem'
            ? merchant.trim() || 'Per diem'
            : merchant.trim()

      const entry: Entry = {
        id: uid(),
        kind,
        date,
        merchant: label,
        note: note.trim(),
        categoryId,
        categorySource: categoryTouched ? 'manual' : 'auto',
        paymentMethod,
        province,
        total: computed.total,
        taxRecoverable: computed.taxRecoverable,
        taxOther: computed.taxOther,
        net: computed.net,
        billable,
        reimbursed: false,
        createdAt: now,
        updatedAt: now,
        ...(kind === 'mileage'
          ? {
              mileage: {
                km: parseNumber(km),
                ratePerKm: parseMoney(mileageRate),
                from: tripFrom.trim(),
                to: tripTo.trim(),
              },
            }
          : {}),
        ...(kind === 'perdiem'
          ? { perDiem: { days: parseNumber(days), ratePerDay: parseMoney(perDiemRate) } }
          : {}),
      }

      await saveEntry(entry, receipt)
      onSaved(`Saved ${money(entry.total)} · ${categoryLabel(entry.categoryId)}`)
      reset()
    } finally {
      setSaving(false)
    }
  }

  const showSuggestion =
    kind === 'expense' &&
    settings.autoCategorize &&
    suggestion.source !== 'none' &&
    merchant.trim().length > 1

  return (
    <div className="screen">
      <div className="segmented" role="group" aria-label="Entry type">
        {(
          [
            ['expense', 'Expense'],
            ['mileage', 'Mileage'],
            ['perdiem', 'Per diem'],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)}>
            {label}
          </button>
        ))}
      </div>

      <div className="card">
        {kind === 'expense' && (
          <label className="field amount-input">
            <span>Amount ({enteredAs === 'included' ? 'tax included' : 'before tax'})</span>
            <input
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </label>
        )}

        {kind === 'mileage' && (
          <>
            <label className="field amount-input">
              <span>Distance (km)</span>
              <input
                inputMode="decimal"
                placeholder="0"
                value={km}
                onChange={(event) => setKm(event.target.value)}
              />
            </label>
            <div className="row">
              <label className="field">
                <span>From</span>
                <input
                  value={tripFrom}
                  placeholder="Office"
                  onChange={(event) => setTripFrom(event.target.value)}
                />
              </label>
              <label className="field">
                <span>To</span>
                <input
                  value={tripTo}
                  placeholder="Client site"
                  onChange={(event) => setTripTo(event.target.value)}
                />
              </label>
            </div>
            <label className="field">
              <span>Rate per km</span>
              <input
                inputMode="decimal"
                value={mileageRate}
                onChange={(event) => setMileageRate(event.target.value)}
              />
            </label>
          </>
        )}

        {kind === 'perdiem' && (
          <>
            <div className="row">
              <label className="field">
                <span>Days</span>
                <input
                  inputMode="decimal"
                  value={days}
                  onChange={(event) => setDays(event.target.value)}
                />
              </label>
              <label className="field">
                <span>Rate per day</span>
                <input
                  inputMode="decimal"
                  value={perDiemRate}
                  onChange={(event) => setPerDiemRate(event.target.value)}
                />
              </label>
            </div>
            <label className="field">
              <span>Trip / purpose</span>
              <input
                value={merchant}
                placeholder="Calgary site visit"
                onChange={(event) => setMerchant(event.target.value)}
              />
            </label>
          </>
        )}

        {kind === 'expense' && (
          <label className="field">
            <span>Merchant</span>
            <input
              value={merchant}
              placeholder="Tim Hortons"
              autoCapitalize="words"
              onChange={(event) => setMerchant(event.target.value)}
            />
          </label>
        )}

        <label className="field">
          <span>Date</span>
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
      </div>

      {showSuggestion && (
        <div className="auto-hint">
          <span style={{ fontSize: 20 }}>{categoryEmoji(suggestion.categoryId)}</span>
          <div className="grow">
            <div>
              {categoryTouched ? 'Auto-suggestion was ' : 'Filed as '}
              <b>{categoryLabel(suggestion.categoryId)}</b>
            </div>
            <span className="confidence">
              {suggestion.reason} · {Math.round(suggestion.confidence * 100)}% confident
              {suggestion.source === 'learned' ? ' · learned' : ''}
            </span>
            <span className="confidence-bar">
              <i style={{ width: `${Math.round(suggestion.confidence * 100)}%` }} />
            </span>
          </div>
          {categoryTouched && suggestion.categoryId !== categoryId && (
            <button
              type="button"
              className="chip"
              onClick={() => {
                setCategoryId(suggestion.categoryId)
                setCategoryTouched(false)
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}

      <div className="card">
        <h2>Category</h2>
        <CategoryPicker
          value={categoryId}
          recent={recentCategories}
          onChange={(id) => {
            setCategoryId(id)
            setCategoryTouched(true)
          }}
        />
      </div>

      {kind === 'expense' && (
        <div className="card">
          <h2>Sales tax</h2>
          <div className="row" style={{ marginBottom: 12 }}>
            <label className="field" style={{ marginBottom: 0 }}>
              <span>Province</span>
              <select value={province} onChange={(event) => setProvince(event.target.value)}>
                {TAX_PROFILES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.code} · {(item.gstHst * 100).toFixed(0)}%
                    {item.pst ? ` + ${(item.pst * 100).toFixed(item.code === 'QC' ? 3 : 0)}% ${item.pstLabel}` : ''}
                  </option>
                ))}
              </select>
            </label>
            <label className="field" style={{ marginBottom: 0 }}>
              <span>Amount is</span>
              <select
                value={enteredAs}
                onChange={(event) => setEnteredAs(event.target.value as 'included' | 'excluded')}
              >
                <option value="included">Tax included</option>
                <option value="excluded">Before tax</option>
              </select>
            </label>
          </div>

          <label className="spread" style={{ marginBottom: 12 }}>
            <span className="tiny muted">
              Taxable purchase (uncheck for zero-rated or exempt items)
            </span>
            <input
              type="checkbox"
              checked={taxable}
              onChange={(event) => setTaxable(event.target.checked)}
            />
          </label>

          <div className="taxgrid">
            <span className="k">Net</span>
            <span className="v">{money(computed.net)}</span>
            <span className="k">
              {profile.gstHst === 0.05 ? 'GST' : 'HST'} ({(profile.gstHst * 100).toFixed(0)}%)
              {profile.pstRecoverable ? ` + ${profile.pstLabel}` : ''}
            </span>
            <span className="v">{money(computed.taxRecoverable)}</span>
            {computed.taxOther > 0 && (
              <>
                <span className="k">
                  {profile.pstLabel} ({(profile.pst * 100).toFixed(0)}%) · not recoverable
                </span>
                <span className="v">{money(computed.taxOther)}</span>
              </>
            )}
            <span className="k total">Total</span>
            <span className="v total">{money(computed.total)}</span>
          </div>
        </div>
      )}

      {kind !== 'expense' && computed.total > 0 && (
        <div className="card">
          <div className="taxgrid">
            <span className="k">
              {kind === 'mileage'
                ? `${parseNumber(km) || 0} km × ${money(parseMoney(mileageRate))}`
                : `${parseNumber(days) || 0} day(s) × ${money(parseMoney(perDiemRate))}`}
            </span>
            <span className="v total">{money(computed.total)}</span>
          </div>
          <p className="tiny muted" style={{ margin: '10px 0 0' }}>
            {kind === 'mileage'
              ? 'Mileage allowances carry no recoverable sales tax; keep a log of the trip purpose.'
              : 'Per diem allowances are recorded gross. Check your policy for taxable-benefit limits.'}
          </p>
        </div>
      )}

      <div className="card">
        <h2>Receipt</h2>
        <ReceiptField pending={receipt} onPick={setReceipt} />
      </div>

      <div className="card">
        <div className="row" style={{ marginBottom: 12 }}>
          <label className="field" style={{ marginBottom: 0 }}>
            <span>Paid with</span>
            <select
              value={paymentMethod}
              onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}
            >
              {(['Card', 'Bank', 'Other'] as const).map((group) => (
                <optgroup key={group} label={group}>
                  {PAYMENT_METHODS.filter((method) => method.group === group).map((method) => (
                    <option key={method.id} value={method.id}>
                      {method.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        </div>
        <label className="field">
          <span>Note</span>
          <textarea
            value={note}
            placeholder="Who was there, what it was for"
            onChange={(event) => setNote(event.target.value)}
          />
        </label>
        <label className="spread">
          <span className="tiny muted">Billable to a client</span>
          <input
            type="checkbox"
            checked={billable}
            onChange={(event) => setBillable(event.target.checked)}
          />
        </label>
      </div>

      <button type="button" className="btn primary block" disabled={!canSave || saving} onClick={handleSave}>
        {saving ? 'Saving…' : `Save ${computed.total > 0 ? money(computed.total) : 'entry'}`}
      </button>
    </div>
  )
}
