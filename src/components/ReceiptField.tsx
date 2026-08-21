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
  const cameraRef = useRef<HTMLInputElement>(null)
  const libraryRef = useRef<HTMLInputElement>(null)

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
      {/* Two inputs on purpose: iOS treats `capture` as "camera only" and hides
          the photo library, so a single control cannot offer both. */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFile}
        style={{ display: 'none' }}
      />
      <input
        ref={libraryRef}
        type="file"
        accept="image/*,.heic,.heif"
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
        <div className="row">
          <button
            type="button"
            className="btn"
            onClick={() => cameraRef.current?.click()}
            disabled={busy}
          >
            {busy ? 'Processing…' : '📷 Take photo'}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => libraryRef.current?.click()}
            disabled={busy}
          >
            🖼️ Choose photo
          </button>
        </div>
      )}

      {url && (
        <div className="spread" style={{ marginTop: 8 }}>
          <span className="tiny muted">Stored on this device · {formatBytes(size)}</span>
          <div className="chips">
            <button type="button" className="chip" onClick={() => cameraRef.current?.click()}>
              Retake
            </button>
            <button type="button" className="chip" onClick={() => libraryRef.current?.click()}>
              Choose
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
