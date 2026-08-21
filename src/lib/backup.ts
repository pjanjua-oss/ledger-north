import { entriesRepo, learnedRepo, receiptsRepo, settingsRepo } from '../data/db'
import type { Entry, LearnedRule, Settings } from '../domain/types'

interface BackupFile {
  /** Format marker, deliberately unchanged by the rename - older backups must
   *  still restore. */
  app: string
  version: number
  exportedAt: string
  settings: Settings
  learned: LearnedRule[]
  entries: Entry[]
  receipts?: { id: string; type: string; data: string }[]
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

function base64ToBlob(data: string, type: string): Blob {
  const binary = atob(data)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type })
}

export async function createBackup(includeReceipts: boolean): Promise<Blob> {
  const [entries, learned, settings] = await Promise.all([
    entriesRepo.all(),
    learnedRepo.all(),
    settingsRepo.get(),
  ])

  const payload: BackupFile = {
    app: 'personnel-expense-tracker',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    learned,
    entries,
  }

  if (includeReceipts) {
    const receipts = await receiptsRepo.all()
    payload.receipts = await Promise.all(
      receipts.map(async (receipt) => ({
        id: receipt.id,
        type: receipt.type,
        data: await blobToBase64(receipt.blob),
      })),
    )
  }

  return new Blob([JSON.stringify(payload)], { type: 'application/json' })
}

export interface RestoreResult {
  entries: number
  receipts: number
  learned: number
}

/** Merge a backup into the current database; same ids overwrite. */
export async function restoreBackup(file: File): Promise<RestoreResult> {
  const parsed = JSON.parse(await file.text()) as BackupFile
  if (parsed?.app !== 'personnel-expense-tracker' || !Array.isArray(parsed.entries)) {
    throw new Error('That file is not an Expense Tracker backup.')
  }

  await Promise.all(parsed.entries.map((entry) => entriesRepo.put(entry)))
  await Promise.all((parsed.learned ?? []).map((rule) => learnedRepo.put(rule)))
  await Promise.all(
    (parsed.receipts ?? []).map((receipt) =>
      receiptsRepo.put({
        id: receipt.id,
        blob: base64ToBlob(receipt.data, receipt.type),
        type: receipt.type,
        addedAt: Date.now(),
      }),
    ),
  )
  if (parsed.settings) await settingsRepo.put(parsed.settings)

  return {
    entries: parsed.entries.length,
    receipts: parsed.receipts?.length ?? 0,
    learned: parsed.learned?.length ?? 0,
  }
}

export async function wipeEverything(): Promise<void> {
  await Promise.all([entriesRepo.clear(), receiptsRepo.clear(), learnedRepo.clear()])
}
