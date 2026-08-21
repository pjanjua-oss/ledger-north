import { useEffect, useRef, useState } from 'react'
import { receiptsRepo } from '../data/db'
import { compressImage, formatBytes } from '../lib/image'

interface Props {
  /** Existing stored receipt to show when editing an entry. */
  receiptId?: string
  /** Newly picked blob, owned by the parent form until it saves. */
  pending: Blob | null
  onPick: (blob: Blob | null) => void
  onClearStored?: () => void
}

export function ReceiptField({ receiptId, pending, onPick, onClearStored }: Props) {
  const [url, setUrl] = useState<string | null>(null)
  const [size, setSize] = useState<number>(0)
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let revoked: string | null = null
    let cancelled = false

    async function load() {
      const blob = pending ?? (receiptId ? (await receiptsRepo.get(receiptId))?.blob : null)
      if (cancelled || !blob) {
        if (!cancelled) {
          setUrl(null)
          setSize(0)
        }
        return
      }
      revoked = URL.createObjectURL(blob)
      setUrl(revoked)
      setSize(blob.size)
    }

    void load()
    return () => {
      cancelled = true
      if (revoked) URL.revokeObjectURL(revoked)
    }
  }, [pending, receiptId])

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Reset so picking the same file twice still fires a change event.
    event.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      onPick(await compressImage(file))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFile}
        style={{ display: 'none' }}
      />
      {url ? (
        <div className="receipt-preview">
          <img src={url} alt="Receipt" />
          <button
            type="button"
            className="remove"
            onClick={() => {
              onPick(null)
              onClearStored?.()
            }}
          >
            Remove
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="receipt-drop"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
        >
          {busy ? 'Processing photo…' : '📷  Take or choose a receipt photo'}
        </button>
      )}
      {url && (
        <div className="spread" style={{ marginTop: 8 }}>
          <span className="tiny muted">Stored on this device · {formatBytes(size)}</span>
          <button type="button" className="chip" onClick={() => inputRef.current?.click()}>
            Replace
          </button>
        </div>
      )}
    </div>
  )
}
