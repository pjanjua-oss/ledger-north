import type { Account, JournalEntry } from '../types';
import { computeAccountBalances, filterEntriesByDateRange } from './computeAccountBalances';

export interface GeneralLedgerLine {
  entryId: number;
  entryDate: string;
  memo: string | null;
  reference: string | null;
  description: string | null;
  debitCents: number;
  creditCents: number;
  runningBalanceCents: number;
}

export interface GeneralLedgerResult {
  account: Account;
  openingBalanceCents: number;
  lines: GeneralLedgerLine[];
  closingBalanceCents: number;
}

function dayBefore(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function generalLedger(
  account: Account,
  entries: JournalEntry[],
  dateFrom: string,
  dateTo: string,
): GeneralLedgerResult {
  const priorEntries = filterEntriesByDateRange(entries, undefined, dayBefore(dateFrom));
  const openingBalanceCents = computeAccountBalances([account], priorEntries).get(account.id)!.balanceCents;

  const periodEntries = filterEntriesByDateRange(entries, dateFrom, dateTo)
    .filter((e) => e.status === 'posted')
    .sort((a, b) => a.entryDate.localeCompare(b.entryDate) || a.id - b.id);

  let running = openingBalanceCents;
  const lines: GeneralLedgerLine[] = [];

  for (const entry of periodEntries) {
    for (const line of entry.lines) {
      if (line.accountId !== account.id) continue;
      const signedDelta =
        account.normalBalance === 'Debit'
          ? line.debitCents - line.creditCents
          : line.creditCents - line.debitCents;
      running += signedDelta;
      lines.push({
        entryId: entry.id,
        entryDate: entry.entryDate,
        memo: entry.memo,
        reference: entry.reference,
        description: line.description,
        debitCents: line.debitCents,
        creditCents: line.creditCents,
        runningBalanceCents: running,
      });
    }
  }

  return { account, openingBalanceCents, lines, closingBalanceCents: running };
}
