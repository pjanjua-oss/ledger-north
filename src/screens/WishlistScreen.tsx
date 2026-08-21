import { useEffect, useMemo, useState } from 'react'
import { wishesRepo } from '../data/db'
import { useStore } from '../data/storeContext'
import { shareOrDownload } from '../domain/export'
import { formatDate, todayISO, uid } from '../domain/money'
import { PRIORITIES, priorityLabel, type WishItem } from '../domain/wishlist'
import { buildFeedbackBody, mailtoLink, smsLink, whatsappLink } from '../domain/feedback'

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

  /** Mark everything as sent once a send route has actually been opened. */
  async function markSent() {
    const open = items.filter((item) => item.status === 'open')
    if (!open.length) return
    await Promise.all(open.map((item) => wishesRepo.put({ ...item, status: 'sent' })))
    setItems((current) =>
      current.map((item) => (item.status === 'open' ? { ...item, status: 'sent' } : item)),
    )
  }

  const body = useMemo(() => buildFeedbackBody(sorted), [sorted])

  async function sendWhatsapp() {
    // Opened in a new tab: from an installed PWA a same-tab navigation would
    // leave the app sitting on WhatsApp with no way back.
    window.open(whatsappLink(settings.feedbackWhatsapp, body), '_blank')
    await markSent()
    onToast('Opening WhatsApp')
  }

  async function sendEmail() {
    location.href = mailtoLink(
      settings.feedbackEmail,
      'Expense Tracker — feature requests',
      body,
    )
    await markSent()
  }

  async function sendSms() {
    location.href = smsLink(settings.feedbackSms, body)
    await markSent()
  }

  async function share() {
    if (!items.length) return
    setBusy(true)
    try {
      const blob = new Blob([body], { type: 'text/plain;charset=utf-8' })
      await shareOrDownload(blob, `expense-tracker-wishlist-${todayISO()}.txt`, 'Feature requests')
      await markSent()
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
          Anything missing, awkward, or worth adding — write it here, then send it straight to{' '}
          {settings.feedbackName || 'the developer'} on WhatsApp. No phone call needed, and you
          keep a copy of everything you've asked for.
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
          Pick how to send — the message is written for you and already addressed to{' '}
          {settings.feedbackName || 'the developer'}. Nothing is sent until you press send in
          WhatsApp, Mail or Messages, and you'll see exactly what goes.
        </p>

        {settings.feedbackWhatsapp && (
          <button
            type="button"
            className="btn primary block"
            style={{ marginBottom: 10 }}
            disabled={!items.length}
            onClick={sendWhatsapp}
          >
            💬 Send on WhatsApp
          </button>
        )}

        <div className="row" style={{ marginBottom: 10 }}>
          {settings.feedbackEmail && (
            <button type="button" className="btn" disabled={!items.length} onClick={sendEmail}>
              ✉️ Email
            </button>
          )}
          {settings.feedbackSms && (
            <button type="button" className="btn" disabled={!items.length} onClick={sendSms}>
              💬 Text
            </button>
          )}
        </div>

        <button
          type="button"
          className="btn ghost block"
          disabled={!items.length || busy}
          onClick={share}
        >
          {busy ? 'Preparing…' : 'Other… (share as a file)'}
        </button>

        {!settings.feedbackWhatsapp && !settings.feedbackEmail && !settings.feedbackSms && (
          <p className="tiny muted" style={{ marginBottom: 0, marginTop: 10 }}>
            No contact is set for this app yet, so only the share option is available. Whoever
            set it up can add a WhatsApp number or email under Settings → Where feedback goes.
          </p>
        )}
      </div>

      <button type="button" className="btn ghost block" onClick={onBack}>
        Back to settings
      </button>
    </div>
  )
}
