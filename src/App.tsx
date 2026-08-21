import { useCallback, useEffect, useMemo, useState } from 'react'
import { EntrySheet } from './components/EntrySheet'
import { useStore } from './data/storeContext'
import { money, monthLabel, todayISO } from './domain/money'
import { ensurePersistentStorage, isIOSSafari, isStandalone } from './lib/platform'
import { AddScreen } from './screens/AddScreen'
import { ImportScreen } from './screens/ImportScreen'
import { ListScreen } from './screens/ListScreen'
import { ReportsScreen } from './screens/ReportsScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { WishlistScreen } from './screens/WishlistScreen'
import logoUrl from './assets/logo.svg'
import type { Entry } from './domain/types'

type Tab = 'add' | 'list' | 'import' | 'reports' | 'settings'

const TABS: { id: Tab; label: string; glyph: string }[] = [
  { id: 'add', label: 'Add', glyph: '➕' },
  { id: 'list', label: 'Entries', glyph: '🧾' },
  { id: 'import', label: 'Import', glyph: '📥' },
  { id: 'reports', label: 'Reports', glyph: '📊' },
  { id: 'settings', label: 'Settings', glyph: '⚙️' },
]

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
}

/** iOS share icon, drawn inline so it renders the same on every device. */
function ShareGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="13"
      height="13"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ verticalAlign: '-2px' }}
      aria-hidden="true"
    >
      <path d="M12 3v13M8 6.5 12 2.5l4 4" />
      <path d="M6 11H4.5v10.5h15V11H18" />
    </svg>
  )
}

export default function App() {
  const { ready, entries } = useStore()
  const [tab, setTab] = useState<Tab>('add')
  const [toast, setToast] = useState('')
  const [selected, setSelected] = useState<Entry | null>(null)
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null)
  const [showIOSHint, setShowIOSHint] = useState(false)
  // A sub-screen of Settings rather than a sixth tab; five is already the most
  // a tab bar carries comfortably on a phone.
  const [showWishlist, setShowWishlist] = useState(false)

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as InstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  useEffect(() => {
    // Safari never fires beforeinstallprompt, so the only way an iPhone user
    // learns about Add to Home Screen is if we tell them - and installing is
    // what stops iOS evicting the database after a week of not opening it.
    if (isIOSSafari() && !isStandalone() && !localStorage.getItem('petr.hideInstallHint')) {
      setShowIOSHint(true)
    }
    void ensurePersistentStorage()
  }, [])

  useEffect(() => {
    // iOS keeps `position: fixed` pinned to the layout viewport while the
    // keyboard shrinks the visual one, which leaves the tab bar stranded across
    // the middle of the screen. Flag the state and let CSS hide it.
    const viewport = window.visualViewport
    if (!viewport) return
    const sync = () => {
      const shrunk = window.innerHeight - viewport.height > 150
      document.body.classList.toggle('keyboard-open', shrunk)
    }
    viewport.addEventListener('resize', sync)
    return () => {
      viewport.removeEventListener('resize', sync)
      document.body.classList.remove('keyboard-open')
    }
  }, [])

  const showToast = useCallback((message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2600)
  }, [])

  const thisMonth = todayISO().slice(0, 7)
  const monthTotal = useMemo(
    () =>
      entries
        .filter((entry) => entry.date.startsWith(thisMonth))
        .reduce((sum, entry) => sum + entry.total, 0),
    [entries, thisMonth],
  )

  // The sheet holds a snapshot; refresh it when the underlying entry changes.
  const liveSelected = selected ? (entries.find((entry) => entry.id === selected.id) ?? null) : null

  const heading: Record<Tab, string> = {
    add: 'Record an expense',
    list: 'Entries',
    import: 'Import statement',
    reports: 'Reports',
    settings: showWishlist ? 'Wish list' : 'Settings',
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img className="brand-mark" src={logoUrl} alt="" width={38} height={38} />
          <div>
            <h1>{heading[tab]}</h1>
            <p className="sub">
              {monthLabel(thisMonth)} · {money(monthTotal)}
              {entries.length ? ` · ${entries.length} total` : ''}
            </p>
          </div>
        </div>
        {installEvent && (
          <button
            type="button"
            className="chip"
            onClick={async () => {
              await installEvent.prompt()
              setInstallEvent(null)
            }}
          >
            Install app
          </button>
        )}
      </header>

      {showIOSHint && (
        <div className="install-hint">
          <div className="grow">
            <b>Add this to your Home Screen</b>
            <span className="tiny muted">
              Tap <ShareGlyph /> Share in Safari, then <b>Add to Home Screen</b>. It runs
              full-screen, works offline, and — importantly — stops iOS from clearing your
              expenses after a week.
            </span>
          </div>
          <button
            type="button"
            className="chip"
            onClick={() => {
              localStorage.setItem('petr.hideInstallHint', '1')
              setShowIOSHint(false)
            }}
          >
            Got it
          </button>
        </div>
      )}

      {!ready ? (
        <div className="empty">Loading your data…</div>
      ) : (
        <>
          {tab === 'add' && <AddScreen onSaved={showToast} />}
          {tab === 'list' && <ListScreen onOpen={setSelected} />}
          {tab === 'import' && <ImportScreen onToast={showToast} onDone={() => setTab('list')} />}
          {tab === 'reports' && <ReportsScreen onToast={showToast} />}
          {tab === 'settings' &&
            (showWishlist ? (
              <WishlistScreen onToast={showToast} onBack={() => setShowWishlist(false)} />
            ) : (
              <SettingsScreen onToast={showToast} onOpenWishlist={() => setShowWishlist(true)} />
            ))}
        </>
      )}

      {liveSelected && (
        <EntrySheet entry={liveSelected} onClose={() => setSelected(null)} onToast={showToast} />
      )}

      {toast && <div className="toast">{toast}</div>}

      <nav className="tabbar">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-current={tab === item.id ? 'page' : undefined}
            onClick={() => {
              if (item.id !== 'settings') setShowWishlist(false)
              setTab(item.id)
            }}
          >
            <span className="glyph">{item.glyph}</span>
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
