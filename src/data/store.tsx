import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  entriesRepo,
  learnedRepo,
  peopleRepo,
  receiptsRepo,
  settingsRepo,
  DEFAULT_SETTINGS,
} from './db'
import { isSample, sampleEntries, samplePeople } from '../domain/sampleData'
import { todayISO } from '../domain/money'
import { StoreContext } from './storeContext'
import { learnFrom } from '../domain/categorize'
import type { Entry, LearnedRule, Settings } from '../domain/types'
import { uid } from '../domain/money'

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [entries, setEntries] = useState<Entry[]>([])
  const [learned, setLearned] = useState<LearnedRule[]>([])
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)

  const reload = useCallback(async () => {
    const [loadedEntries, loadedLearned, loadedSettings] = await Promise.all([
      entriesRepo.all(),
      learnedRepo.all(),
      settingsRepo.get(),
    ])
    loadedEntries.sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)))
    setEntries(loadedEntries)
    setLearned(loadedLearned)
    setSettings(loadedSettings)
  }, [])

  useEffect(() => {
    reload()
      .catch((error) => console.error('Failed to load local database', error))
      .finally(() => setReady(true))
  }, [reload])

  const saveEntry = useCallback(
    async (entry: Entry, receipt?: Blob | null) => {
      const next = { ...entry, updatedAt: Date.now() }

      if (receipt) {
        const receiptId = next.receiptId ?? uid()
        await receiptsRepo.put({
          id: receiptId,
          blob: receipt,
          type: receipt.type || 'image/jpeg',
          addedAt: Date.now(),
        })
        next.receiptId = receiptId
      }

      await entriesRepo.put(next)

      // Teach the categorizer from every save, not only explicit corrections -
      // confirming the suggestion is itself a signal.
      // Mileage and per diem carry a trip description rather than a merchant,
      // so they would only pollute the merchant table.
      const updatedLearned =
        next.kind === 'expense' ? learnFrom(learned, next.merchant, next.categoryId) : learned
      // learnFrom only allocates new objects for rules it touched, so identity
      // is an exact diff of what needs writing back.
      const dirty = updatedLearned.filter((rule) => !learned.includes(rule))
      if (dirty.length) {
        await Promise.all(dirty.map((rule) => learnedRepo.put(rule)))
        setLearned(updatedLearned)
      }

      setEntries((current) => {
        const without = current.filter((item) => item.id !== next.id)
        return [next, ...without].sort((a, b) =>
          a.date === b.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date),
        )
      })
    },
    [learned],
  )

  const importEntries = useCallback(
    async (incoming: Entry[], teach: { merchant: string; categoryId: string }[]) => {
      await Promise.all(incoming.map((entry) => entriesRepo.put(entry)))

      // Only merchants the user actually re-categorized during review are worth
      // learning from. Folding in every accepted suggestion would let one
      // import's guesses harden into rules across the whole merchant table.
      let updatedLearned = learned
      for (const lesson of teach) {
        updatedLearned = learnFrom(updatedLearned, lesson.merchant, lesson.categoryId)
      }
      const dirty = updatedLearned.filter((rule) => !learned.includes(rule))
      if (dirty.length) {
        await Promise.all(dirty.map((rule) => learnedRepo.put(rule)))
        setLearned(updatedLearned)
      }

      setEntries((current) =>
        [...incoming, ...current].sort((a, b) =>
          a.date === b.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date),
        ),
      )
    },
    [learned],
  )

  /** Demo data, for seeing the app populated or showing it to someone. */
  const loadSampleData = useCallback(async () => {
    const generated = sampleEntries(todayISO())
    await Promise.all(generated.map((entry) => entriesRepo.put(entry)))
    await Promise.all(samplePeople().map((person) => peopleRepo.put(person)))
    await reload()
    return generated.length
  }, [reload])

  /** Removes exactly what loadSampleData added, by id prefix - never real data. */
  const removeSampleData = useCallback(async () => {
    const all = await entriesRepo.all()
    const samples = all.filter((entry) => isSample(entry.id))
    await Promise.all(samples.map((entry) => entriesRepo.remove(entry.id)))
    const people = await peopleRepo.all()
    await Promise.all(
      people.filter((person) => isSample(person.id)).map((person) => peopleRepo.remove(person.id)),
    )
    await reload()
    return samples.length
  }, [reload])

  const deleteEntry = useCallback(
    async (id: string) => {
      const target = entries.find((entry) => entry.id === id)
      if (target?.receiptId) await receiptsRepo.remove(target.receiptId)
      await entriesRepo.remove(id)
      setEntries((current) => current.filter((entry) => entry.id !== id))
    },
    [entries],
  )

  const updateSettings = useCallback(async (patch: Partial<Settings>) => {
    setSettings((current) => {
      const next = { ...current, ...patch }
      void settingsRepo.put(next)
      return next
    })
  }, [])

  const forgetRule = useCallback(async (key: string) => {
    await learnedRepo.remove(key)
    setLearned((current) => current.filter((rule) => rule.key !== key))
  }, [])

  const value = useMemo(
    () => ({ ready, entries, learned, settings, saveEntry, importEntries, deleteEntry, updateSettings, forgetRule, reload, loadSampleData, removeSampleData }),
    [ready, entries, learned, settings, saveEntry, importEntries, deleteEntry, updateSettings, forgetRule, reload, loadSampleData, removeSampleData],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

