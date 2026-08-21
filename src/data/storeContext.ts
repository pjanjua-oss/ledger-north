import { createContext, useContext } from 'react'
import type { Entry, LearnedRule, Settings } from '../domain/types'

export interface StoreValue {
  ready: boolean
  entries: Entry[]
  learned: LearnedRule[]
  settings: Settings
  saveEntry: (entry: Entry, receipt?: Blob | null) => Promise<void>
  importEntries: (
    entries: Entry[],
    teach: { merchant: string; categoryId: string }[],
  ) => Promise<void>
  deleteEntry: (id: string) => Promise<void>
  updateSettings: (patch: Partial<Settings>) => Promise<void>
  forgetRule: (key: string) => Promise<void>
  reload: () => Promise<void>
  loadSampleData: () => Promise<number>
  removeSampleData: () => Promise<number>
}

/**
 * The context lives apart from the provider component so that editing the
 * provider during development doesn't hand consumers a brand-new context
 * object mid-Fast-Refresh.
 */
export const StoreContext = createContext<StoreValue | null>(null)

export function useStore(): StoreValue {
  const context = useContext(StoreContext)
  if (!context) throw new Error('useStore must be used inside StoreProvider')
  return context
}
