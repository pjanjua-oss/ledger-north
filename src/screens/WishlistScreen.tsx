import { useEffect, useMemo, useState } from 'react'
import { wishesRepo } from '../data/db'
import { useStore } from '../data/storeContext'
import { shareOrDownload } from '../domain/export'
import { formatDate, todayISO, uid } from '../domain/money'
import { PRIORITIES, priorityLabel, wishlistToText, type WishItem } from '../domain/wishlist'

interface Props {
  onToast: (message: string) => void
  onBack: () => void
}

export function WishlistScreen({ onToast, onBack }: Props) {
  const { settings } = useStore()
  const [items, setItems] = useState<WishItem[]>([])
  const [text, setText] = useState('')
  const [from, setFrom] = useState(settings.preparerName)
  const [priority, setPriority] = useState<WishItem['priority']>('useful')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void wishesRepo.all().then((all) => {
      all.sort((a, b) => b.createdAt - a.createdAt)
      setItems(all)
    })
  }, [])

  const sorted = useMemo(() => {
    const rank: Record<WishItem['priority'], number> = { blocking: 0, useful: 1, nice: 2 }
    return [...items].sort(
      (a, b) => rank[a.priority] - rank[b.priority] || b.createdAt - a.createdAt,
    )
  }, [items])

  async function add() {
    const body = text.trim()
    if (!body) return
    const item: WishItem = {
      id: uid(),
      text: body,
      from: from.trim(),
      priority,
      status: 'open',
      createdAt: Date.now(),
    }
    await wishesRepo.put(item)
    setItems((current) => [item, ...current])
    setText('')
    onToast('Added to the wish list')
  }

  async function remove(id: string) {
    await wishesRepo.remove(id)
    setItems((current) => current.filter((item) => item.id !== id))
  }

  async function send() {
    if (!items.length) return
    setBusy(true)
    try {
      const body = wishlistToText(sorted)
      const blob = new Blob([body], { type: 'text/plain;charset=utf-8' })
      await shareOrDownload(blob, `expense-tracker-wishlist-${todayISO()}.txt`, 'Feature requests')
      await Promise.all(
        items
          .filter((item) => item.status === 'open')
          .map((item) => wishesRepo.put({ ...item, status: 'sent' })),
      )
      setItems((current) =>
        current.map((item) => (item.status === 'open' ? { ...item, status: 'sent' } : item)),
      )
      onToast('Wish list ready to send')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen">
      <div className="card">
        <h2>What would make this better?</h2>
        <p className="tiny muted" style={{ marginTop: 0 }}>
          Anything missing, awkward, or worth adding — write it here. Nothing is sent
          anywhere on its own; when you're ready, tap Send and choose email or Messages.
        </p>

        <label className="field">
          <span>Your request</span>
          <textarea
            value={text}
            placeholder="e.g. Let me split one receipt across two categories"
            onChange={(event) => setText(event.target.value)}
          />
        </label>

        <label className="field">
          <span>How much would it help?</span>
          <select
            value={priority}
            onChange={(event) => setPriority(event.target.value as WishItem['priority'])}
          >
            {PRIORITIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label} — {item.hint}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Your name (so requests stay attributable)</span>
          <input
            value={from}
            placeholder="Optional"
            onChange={(event) => setFrom(event.target.value)}
          />
        </label>

        <button type="button" className="btn primary block" disabled={!text.trim()} onClick={add}>
          Add to wish list
        </button>
      </div>

      {sorted.length > 0 && (
        <div className="daygroup">
          <h3>
            <span>Wish list</span>
            <span>{sorted.length}</span>
          </h3>
          {sorted.map((item) => (
            <div className="entry" key={item.id} style={{ cursor: 'default', alignItems: 'flex-start' }}>
              <span className="icon" style={{ marginTop: 2 }}>
                {item.priority === 'blocking' ? '🔴' : item.priority === 'useful' ? '🟡' : '🟢'}
              </span>
              <span className="body">
                <span className="name" style={{ whiteSpace: 'normal' }}>
                  {item.text}
                </span>
                <span className="meta">
                  {priorityLabel(item.priority)}
                  {item.from ? ` · ${item.from}` : ''} · {formatDate(
                    new Date(item.createdAt).toISOString().slice(0, 10),
                  )}
                  {item.status === 'sent' ? ' · sent' : ''}
                </span>
              </span>
              <button
                type="button"
                className="chip"
                onClick={() => void remove(item.id)}
                aria-label="Remove request"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <h2>Send it</h2>
        <p className="tiny muted" style={{ marginTop: 0 }}>
          This app keeps everything on your device, so a request can't reach the developer by
          itself. Sending opens the share sheet with the list as plain text — email it, text
          it, whatever is easiest.
        </p>
        <button
          type="button"
          className="btn primary block"
          disabled={!items.length || busy}
          onClick={send}
        >
          {busy ? 'Preparing…' : `Send ${items.length} request${items.length === 1 ? '' : 's'}`}
        </button>
      </div>

      <button type="button" className="btn ghost block" onClick={onBack}>
        Back to settings
      </button>
    </div>
  )
}
