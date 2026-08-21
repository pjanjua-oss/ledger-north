import { useCallback, useEffect, useMemo, useState } from 'react'
import { EntrySheet } from './components/EntrySheet'
import { useStore } from './data/storeContext'
import { money, monthLabel, todayISO } from './domain/money'
import { AddScreen } from './screens/AddScreen'
import { ListScreen } from './screens/ListScreen'
import { ReportsScreen } from './screens/ReportsScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import type { Entry } from './domain/types'

type Tab = 'add' | 'list' | 'reports' | 'settings'

const TABS: { id: Tab; label: string; glyph: string }[] = [
  { id: 'add', label: 'Add', glyph: '➕' },
  { id: 'list', label: 'Entries', glyph: '🧾' },
  { id: 'reports', label: 'Reports', glyph: '📊' },
  { id: 'settings', label: 'Settings', glyph: '⚙️' },
]

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
}

export default function App() {
  const { ready, entries } = useStore()
  const [tab, setTab] = useState<Tab>('add')
  const [toast, setToast] = useState('')
  const [selected, setSelected] = useState<Entry | null>(null)
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null)

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as InstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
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
    reports: 'Reports',
    settings: 'Settings',
  }

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1>{heading[tab]}</h1>
          <p className="sub">
            {monthLabel(thisMonth)} · {money(monthTotal)}
            {entries.length ? ` · ${entries.length} total` : ''}
          </p>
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

      {!ready ? (
        <div className="empty">Loading your data…</div>
      ) : (
        <>
          {tab === 'add' && <AddScreen onSaved={showToast} />}
          {tab === 'list' && <ListScreen onOpen={setSelected} />}
          {tab === 'reports' && <ReportsScreen onToast={showToast} />}
          {tab === 'settings' && <SettingsScreen onToast={showToast} />}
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
            onClick={() => setTab(item.id)}
          >
            <span className="glyph">{item.glyph}</span>
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
