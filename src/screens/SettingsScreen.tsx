import { useEffect, useRef, useState } from 'react'
import { useStore } from '../data/storeContext'
import { categoryEmoji, categoryLabel } from '../domain/categories'
import { shareOrDownload } from '../domain/export'
import { decimal, parseMoney, todayISO } from '../domain/money'
import { TAX_PROFILES } from '../domain/tax'
import { createBackup, restoreBackup, wipeEverything } from '../lib/backup'
import { formatBytes } from '../lib/image'
import { ensurePersistentStorage, isIOS, isStandalone, type StorageStatus } from '../lib/platform'

interface Props {
  onToast: (message: string) => void
  onOpenWishlist: () => void
}

export function SettingsScreen({ onToast, onOpenWishlist }: Props) {
  const { settings, updateSettings, learned, forgetRule, entries, reload, loadSampleData, removeSampleData } =
    useStore()
  const hasSample = entries.some((entry) => entry.id.startsWith('sample-'))
  const [storage, setStorage] = useState<StorageStatus | null>(null)
  const [includeReceipts, setIncludeReceipts] = useState(true)
  const [confirmWipe, setConfirmWipe] = useState(false)
  const [busy, setBusy] = useState(false)
  const restoreInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    void ensurePersistentStorage().then(setStorage)
  }, [entries.length])

  async function handleBackup() {
    setBusy(true)
    try {
      const blob = await createBackup(includeReceipts)
      await shareOrDownload(blob, `expense-backup-${todayISO()}.json`, 'Expense backup')
      onToast('Backup created')
    } finally {
      setBusy(false)
    }
  }

  async function handleRestore(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      const result = await restoreBackup(file)
      await reload()
      onToast(`Restored ${result.entries} entries, ${result.receipts} receipts`)
    } catch (error) {
      onToast((error as Error).message || 'Could not read that backup')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen">
      <div className="card">
        <h2>Wish list</h2>
        <p className="tiny muted" style={{ marginTop: 0 }}>
          Missing something, or want it to work differently? Write it down here. Requests stay
          on this device until you choose to send them.
        </p>
        <button type="button" className="btn primary block" onClick={onOpenWishlist}>
          ✨ Open the wish list
        </button>
      </div>

      <div className="card">
        <h2>Where feedback goes</h2>
        <p className="tiny muted" style={{ marginTop: 0 }}>
          Set once by whoever hands out the app. Anyone using it can then send a request from
          the wish list without knowing your details or having to phone you.
        </p>
        <label className="field">
          <span>WhatsApp number (with country code, e.g. 14165551234)</span>
          <input
            inputMode="tel"
            defaultValue={settings.feedbackWhatsapp}
            placeholder="14165551234"
            onBlur={(event) =>
              void updateSettings({ feedbackWhatsapp: event.target.value.replace(/\D/g, '') })
            }
          />
        </label>
        <label className="field">
          <span>Email</span>
          <input
            type="email"
            inputMode="email"
            defaultValue={settings.feedbackEmail}
            placeholder="you@example.com"
            onBlur={(event) => void updateSettings({ feedbackEmail: event.target.value.trim() })}
          />
        </label>
        <label className="field">
          <span>Text message number (optional)</span>
          <input
            inputMode="tel"
            defaultValue={settings.feedbackSms}
            onBlur={(event) => void updateSettings({ feedbackSms: event.target.value.trim() })}
          />
        </label>
        <label className="field" style={{ marginBottom: 0 }}>
          <span>Your name, as users will see it</span>
          <input
            defaultValue={settings.feedbackName}
            placeholder="the developer"
            onBlur={(event) => void updateSettings({ feedbackName: event.target.value.trim() })}
          />
        </label>
      </div>

      <div className="card">
        <h2>Auto-categorization</h2>
        <label className="spread">
          <span>Suggest a category as I type the merchant</span>
          <input
            type="checkbox"
            checked={settings.autoCategorize}
            onChange={(event) => void updateSettings({ autoCategorize: event.target.checked })}
          />
        </label>
        <p className="tiny muted" style={{ marginBottom: 0 }}>
          Matching runs entirely on this device against a built-in list of Canadian merchants, plus
          whatever you've corrected. Nothing is sent anywhere.
        </p>
      </div>

      <div className="card">
        <h2>What this device has learned ({learned.length})</h2>
        {learned.length === 0 ? (
          <p className="tiny muted" style={{ margin: 0 }}>
            Nothing yet. Save an expense, or correct a category, and the merchant is remembered here.
          </p>
        ) : (
          [...learned]
            .sort((a, b) => b.updatedAt - a.updatedAt)
            .map((rule) => (
              <div className="spread" key={rule.key} style={{ padding: '7px 0' }}>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 14, textTransform: 'capitalize' }}>
                    {rule.key}
                  </span>
                  <span className="tiny muted">
                    {categoryEmoji(rule.categoryId)} {categoryLabel(rule.categoryId)} · {rule.hits}{' '}
                    {rule.hits === 1 ? 'entry' : 'entries'}
                  </span>
                </span>
                <button type="button" className="chip" onClick={() => void forgetRule(rule.key)}>
                  Forget
                </button>
              </div>
            ))
        )}
      </div>

      <div className="card">
        <h2>Sales tax</h2>
        <label className="field">
          <span>Home province</span>
          <select
            value={settings.province}
            onChange={(event) => void updateSettings({ province: event.target.value })}
          >
            {TAX_PROFILES.map((profile) => (
              <option key={profile.code} value={profile.code}>
                {profile.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Amounts are usually entered</span>
          <select
            value={settings.taxEnteredAs}
            onChange={(event) =>
              void updateSettings({ taxEnteredAs: event.target.value as 'included' | 'excluded' })
            }
          >
            <option value="included">Tax included (receipt total)</option>
            <option value="excluded">Before tax</option>
          </select>
        </label>
        <label className="spread">
          <span>
            I'm registered for GST/HST
            <span className="tiny muted" style={{ display: 'block' }}>
              Off means tax is folded into the expense instead of tracked as a credit.
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.gstRegistrant}
            onChange={(event) => void updateSettings({ gstRegistrant: event.target.checked })}
          />
        </label>
      </div>

      <div className="card">
        <h2>Mileage &amp; per diem</h2>
        <div className="row">
          <label className="field">
            <span>Rate / km</span>
            <input
              inputMode="decimal"
              defaultValue={decimal(settings.mileageRatePerKm)}
              onBlur={(event) =>
                void updateSettings({ mileageRatePerKm: parseMoney(event.target.value) })
              }
            />
          </label>
          <label className="field">
            <span>After threshold</span>
            <input
              inputMode="decimal"
              defaultValue={decimal(settings.mileageRateTier2)}
              onBlur={(event) =>
                void updateSettings({ mileageRateTier2: parseMoney(event.target.value) })
              }
            />
          </label>
        </div>
        <div className="row">
          <label className="field">
            <span>Threshold (km/yr)</span>
            <input
              inputMode="numeric"
              defaultValue={String(settings.mileageTierThresholdKm)}
              onBlur={(event) =>
                void updateSettings({
                  mileageTierThresholdKm: Number(event.target.value.replace(/[^0-9]/g, '')) || 0,
                })
              }
            />
          </label>
          <label className="field">
            <span>Per diem / day</span>
            <input
              inputMode="decimal"
              defaultValue={decimal(settings.perDiemRate)}
              onBlur={(event) => void updateSettings({ perDiemRate: parseMoney(event.target.value) })}
            />
          </label>
        </div>
        <p className="tiny muted" style={{ marginBottom: 0 }}>
          Defaults follow CRA's 2025 automobile allowance limits (72¢ on the first 5,000 km, 66¢
          after). Check the current year's rate before filing.
        </p>
      </div>

      <div className="card">
        <h2>Report header</h2>
        <label className="field">
          <span>Business name</span>
          <input
            defaultValue={settings.businessName}
            placeholder="Appears on the PDF report"
            onBlur={(event) => void updateSettings({ businessName: event.target.value })}
          />
        </label>
        <label className="field" style={{ marginBottom: 0 }}>
          <span>Your name</span>
          <input
            defaultValue={settings.preparerName}
            onBlur={(event) => void updateSettings({ preparerName: event.target.value })}
          />
        </label>
      </div>

      <div className="card">
        <h2>Backup &amp; restore</h2>
        <label className="spread" style={{ marginBottom: 12 }}>
          <span>Include receipt photos (larger file)</span>
          <input
            type="checkbox"
            checked={includeReceipts}
            onChange={(event) => setIncludeReceipts(event.target.checked)}
          />
        </label>
        <div className="row">
          <button type="button" className="btn" disabled={busy} onClick={handleBackup}>
            Back up
          </button>
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => restoreInput.current?.click()}
          >
            Restore
          </button>
        </div>
        <input
          ref={restoreInput}
          type="file"
          accept="application/json,.json"
          style={{ display: 'none' }}
          onChange={handleRestore}
        />
        <p className="tiny muted" style={{ marginBottom: 0, marginTop: 10 }}>
          {entries.length} entries stored
          {storage?.supported ? ` · using ${formatBytes(storage.usage)} of this device's storage` : ''}.
          Clearing the browser's site data for this app deletes everything, so keep a backup.
        </p>
      </div>

      <div className="card">
        <h2>Storage safety</h2>
        <div className="spread" style={{ marginBottom: 8 }}>
          <span>Protected from automatic cleanup</span>
          <span className={`pill ${storage?.persisted ? 'good' : 'warn'}`}>
            {storage?.persisted ? 'yes' : 'not yet'}
          </span>
        </div>
        {!storage?.persisted && isIOS() && (
          <p className="tiny muted" style={{ marginBottom: 0 }}>
            {isStandalone()
              ? 'iOS grants this after you use the app a few times. Until then, keep a backup — Safari clears storage for sites left untouched for seven days.'
              : 'Add this app to your Home Screen from the Safari share menu. Until you do, iOS clears its storage after seven days without a visit, and your expenses go with it.'}
          </p>
        )}
        {!storage?.persisted && !isIOS() && (
          <p className="tiny muted" style={{ marginBottom: 0 }}>
            The browser hasn't granted persistent storage yet. Installing the app usually earns
            it; keep a backup in the meantime.
          </p>
        )}
        {storage?.persisted && (
          <p className="tiny muted" style={{ marginBottom: 0 }}>
            This device won't evict your expenses to reclaim space. A backup is still the only
            protection against losing or resetting the phone.
          </p>
        )}
      </div>

      <div className="card">
        <h2>Sample data</h2>
        <p className="tiny muted" style={{ marginTop: 0 }}>
          Three months of realistic entries — groceries, fuel, utilities, a flight and a hotel —
          so the charts and reports have something to show. Useful for demonstrating the app
          without showing anyone real finances.
        </p>
        <div className="row">
          <button
            type="button"
            className="btn"
            disabled={busy || hasSample}
            onClick={async () => {
              setBusy(true)
              try {
                const count = await loadSampleData()
                onToast(`Loaded ${count} sample entries`)
              } finally {
                setBusy(false)
              }
            }}
          >
            {hasSample ? 'Already loaded' : 'Load sample data'}
          </button>
          <button
            type="button"
            className="btn"
            disabled={busy || !hasSample}
            onClick={async () => {
              setBusy(true)
              try {
                const count = await removeSampleData()
                onToast(`Removed ${count} sample entries`)
              } finally {
                setBusy(false)
              }
            }}
          >
            Remove it
          </button>
        </div>
        <p className="tiny muted" style={{ marginBottom: 0, marginTop: 10 }}>
          Removal matches on an internal marker, so it deletes only what it added — your own
          entries are never touched.
        </p>
      </div>

      <div className="card">
        <h2>Danger zone</h2>
        <button
          type="button"
          className="btn danger block"
          onClick={async () => {
            if (!confirmWipe) {
              setConfirmWipe(true)
              return
            }
            await wipeEverything()
            await reload()
            setConfirmWipe(false)
            onToast('All local data erased')
          }}
        >
          {confirmWipe ? 'Tap again to erase everything' : 'Erase all data on this device'}
        </button>
      </div>
    </div>
  )
}
