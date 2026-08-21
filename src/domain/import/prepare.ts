import { merchantKey, suggestCategory } from '../categorize'
import { uid } from '../money'
import { splitTax, taxProfile } from '../tax'
import type { Entry, LearnedRule, Settings } from '../types'
import type { ImportCandidate, RawTransaction } from './types'

/**
 * Turn parsed statement rows into reviewable candidates: auto-categorize each
 * one, and flag anything that looks like it is already in the ledger.
 */

/** Statement descriptions are noisy; compare on a reduced form. */
function dedupeKey(date: string, amount: number, description: string): string {
  return `${date}|${amount}|${merchantKey(description)}`
}

export function buildCandidates(
  transactions: RawTransaction[],
  existing: Entry[],
  learned: LearnedRule[],
): ImportCandidate[] {
  const seen = new Map<string, string>()
  for (const entry of existing) {
    seen.set(dedupeKey(entry.date, entry.total, entry.merchant), entry.id)
  }

  // Guard against the same row appearing twice inside one file as well.
  const withinFile = new Set<string>()

  return transactions.map((raw) => {
    const suggestion = suggestCategory(raw.description, '', learned)
    const key = dedupeKey(raw.date, Math.abs(raw.amount), raw.description)
    const duplicateOf = seen.get(key) ?? (withinFile.has(key) ? 'in-this-file' : undefined)
    withinFile.add(key)

    return {
      id: uid(),
      raw,
      categoryId: suggestion.categoryId,
      confidence: suggestion.confidence,
      reason: suggestion.reason,
      duplicateOf,
      // Credits are money coming in, not expenses; duplicates are already
      // recorded. Both start unselected so the default action is safe.
      selected: raw.amount > 0 && !duplicateOf,
    }
  })
}

export interface CommitOptions {
  settings: Settings
  province: string
  taxIncluded: boolean
  /** False for a card whose purchases carry no recoverable tax. */
  applyTax: boolean
}

export function candidateToEntry(candidate: ImportCandidate, options: CommitOptions): Entry {
  const profile = taxProfile(options.province)
  const gross = Math.abs(candidate.raw.amount)
  const split = splitTax(
    gross,
    profile,
    options.taxIncluded ? 'included' : 'excluded',
    options.applyTax && options.settings.gstRegistrant,
  )
  const now = Date.now()

  return {
    id: uid(),
    kind: 'expense',
    date: candidate.raw.date,
    merchant: candidate.raw.description,
    note: '',
    categoryId: candidate.categoryId,
    // Imported rows carry the categorizer's guess. Marking them 'auto' is what
    // puts them in the Needs review filter until a human confirms one.
    categorySource: 'auto',
    paymentMethod: 'personal-card',
    province: options.province,
    total: split.total,
    taxRecoverable: split.taxRecoverable,
    taxOther: split.taxOther,
    net: split.net,
    billable: false,
    reimbursed: false,
    createdAt: now,
    updatedAt: now,
  }
}

export interface ImportSummary {
  total: number
  selected: number
  duplicates: number
  credits: number
  uncategorized: number
  amount: number
}

export function summarizeCandidates(candidates: ImportCandidate[]): ImportSummary {
  return {
    total: candidates.length,
    selected: candidates.filter((item) => item.selected).length,
    duplicates: candidates.filter((item) => item.duplicateOf).length,
    credits: candidates.filter((item) => item.raw.amount < 0).length,
    uncategorized: candidates.filter(
      (item) => item.selected && item.categoryId === 'uncategorized',
    ).length,
    amount: candidates
      .filter((item) => item.selected)
      .reduce((sum, item) => sum + Math.abs(item.raw.amount), 0),
  }
}
