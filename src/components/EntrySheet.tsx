import { useEffect, useState } from 'react'
import { CategoryPicker } from './CategoryPicker'
import { receiptsRepo } from '../data/db'
import { useStore } from '../data/storeContext'
import { categoryEmoji, categoryLabel, categoryPath } from '../domain/categories'
import { merchantKey } from '../domain/categorize'
import { formatDate, money } from '../domain/money'
import { taxProfile } from '../domain/tax'
import { PAYMENT_METHOD_LABEL, type Entry } from '../domain/types'

interface Props {
  entry: Entry
  onClose: () => void
  onToast: (message: string) => void
}

export function EntrySheet({ entry, onClose, onToast }: Props) {
  const { saveEntry, deleteEntry } = useStore()
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null)
  const [editingCategory, setEditingCategory] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    let url: string | null = null
    let cancelled = false
    if (entry.receiptId) {
      void receiptsRepo.get(entry.receiptId).then((receipt) => {
        if (cancelled || !receipt) return
        url = URL.createObjectURL(receipt.blob)
        setReceiptUrl(url)
      })
    }
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [entry.receiptId])

  const profile = taxProfile(entry.province)

  async function recategorize(categoryId: string) {
    setEditingCategory(false)
    if (categoryId === entry.categoryId) return
    await saveEntry({ ...entry, categoryId, categorySource: 'manual' })
    const key = merchantKey(entry.merchant)
    onToast(
      key
        ? `Learned: "${key}" → ${categoryLabel(categoryId)}`
        : `Moved to ${categoryLabel(categoryId)}`,
    )
  }

  return (
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
      <div className="sheet" onClick={(event) => event.stopPropagation()}>
        <div className="grab" />

        <div className="spread" style={{ marginBottom: 4 }}>
          <div style={{ minWidth: 0 }}>
            <h2 style={{ margin: 0, fontSize: 19, textTransform: 'none', letterSpacing: 0, color: 'var(--text)' }}>
              {entry.merchant || categoryLabel(entry.categoryId)}
            </h2>
            <div className="tiny muted">{formatDate(entry.date)}</div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{money(entry.total)}</div>
        </div>

        <div className="card" style={{ marginTop: 14 }}>
          <div className="spread">
            <span>
              {categoryEmoji(entry.categoryId)} {categoryPath(entry.categoryId)}{' '}
              <span className={`pill ${entry.categorySource === 'auto' ? '' : 'good'}`}>
                {entry.categorySource === 'auto' ? 'auto' : 'you set this'}
              </span>
            </span>
            <button type="button" className="chip" onClick={() => setEditingCategory((v) => !v)}>
              {editingCategory ? 'Cancel' : 'Change'}
            </button>
          </div>
          {editingCategory && (
            <div style={{ marginTop: 12 }}>
              <p className="tiny muted" style={{ marginTop: 0 }}>
                Changing this teaches the app to file "{merchantKey(entry.merchant) || 'this merchant'}"
                here next time.
              </p>
              <CategoryPicker value={entry.categoryId} onChange={recategorize} />
            </div>
          )}
        </div>

        {receiptUrl && (
          <div className="receipt-preview" style={{ marginBottom: 12 }}>
            <img src={receiptUrl} alt="Receipt" style={{ maxHeight: 420, objectFit: 'contain' }} />
          </div>
        )}

        <div className="card">
          <div className="taxgrid">
            <span className="k">Net</span>
            <span className="v">{money(entry.net)}</span>
            {entry.taxRecoverable > 0 && (
              <>
                <span className="k">{profile.gstHst === 0.05 ? 'GST' : 'HST'} (recoverable)</span>
                <span className="v">{money(entry.taxRecoverable)}</span>
              </>
            )}
            {entry.taxOther > 0 && (
              <>
                <span className="k">{profile.pstLabel}</span>
                <span className="v">{money(entry.taxOther)}</span>
              </>
            )}
            <span className="k total">Total</span>
            <span className="v total">{money(entry.total)}</span>
          </div>

          {entry.mileage && (
            <p className="tiny muted" style={{ marginBottom: 0 }}>
              {entry.mileage.km} km × {money(entry.mileage.ratePerKm)}/km
              {entry.mileage.from && ` · ${entry.mileage.from} → ${entry.mileage.to}`}
            </p>
          )}
          {entry.perDiem && (
            <p className="tiny muted" style={{ marginBottom: 0 }}>
              {entry.perDiem.days} day(s) × {money(entry.perDiem.ratePerDay)}/day
            </p>
          )}
          {entry.note && <p style={{ fontSize: 14, marginBottom: 0 }}>{entry.note}</p>}
          <p className="tiny muted" style={{ marginBottom: 0 }}>
            {PAYMENT_METHOD_LABEL.get(entry.paymentMethod) ?? entry.paymentMethod} ·{' '}
            {entry.province}
            {entry.billable ? ' · billable' : ''}
          </p>
        </div>

        <div className="card">
          <label className="spread">
            <span>Reimbursed</span>
            <input
              type="checkbox"
              checked={entry.reimbursed}
              onChange={(event) => void saveEntry({ ...entry, reimbursed: event.target.checked })}
            />
          </label>
          <label className="spread" style={{ marginTop: 12 }}>
            <span>Billable to a client</span>
            <input
              type="checkbox"
              checked={entry.billable}
              onChange={(event) => void saveEntry({ ...entry, billable: event.target.checked })}
            />
          </label>
        </div>

        <div className="row">
          <button type="button" className="btn ghost" onClick={onClose}>
            Done
          </button>
          <button
            type="button"
            className="btn danger"
            onClick={async () => {
              if (!confirmDelete) {
                setConfirmDelete(true)
                return
              }
              await deleteEntry(entry.id)
              onToast('Entry deleted')
              onClose()
            }}
          >
            {confirmDelete ? 'Tap again to delete' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}
