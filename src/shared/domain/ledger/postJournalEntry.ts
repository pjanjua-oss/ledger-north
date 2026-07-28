import type { Account, FiscalPeriod, NewJournalEntryLineInput, Result } from '../types';

/** Structural checks that apply even to in-progress drafts. */
export function validateJournalEntryLines(
  lines: NewJournalEntryLineInput[],
  accounts: Account[],
): Result<void> {
  const accountIds = new Set(accounts.map((a) => a.id));
  for (const line of lines) {
    if (!accountIds.has(line.accountId)) {
      return { ok: false, error: `Account ${line.accountId} does not exist.` };
    }
    if (line.debitCents < 0 || line.creditCents < 0) {
      return { ok: false, error: 'Debit and credit amounts cannot be negative.' };
    }
    if (line.debitCents > 0 && line.creditCents > 0) {
      return { ok: false, error: 'A single line cannot have both a debit and a credit amount.' };
    }
  }
  return { ok: true, data: undefined };
}

export function isDateInLockedPeriod(date: string, fiscalPeriods: FiscalPeriod[]): FiscalPeriod | undefined {
  return fiscalPeriods.find((p) => p.isLocked && date >= p.periodStart && date <= p.periodEnd);
}

/**
 * The single validation gate every posted entry must pass: structurally valid lines, at least two
 * non-zero lines, debits exactly equal credits, and the entry date isn't inside a locked fiscal period.
 * The caller (IPC handler) must run this before the insert transaction and reject on failure —
 * it is the only thing standing between the UI and an unbalanced ledger.
 */
export function validateJournalEntryForPosting(
  input: { entryDate: string; lines: NewJournalEntryLineInput[] },
  accounts: Account[],
  fiscalPeriods: FiscalPeriod[],
): Result<{ totalDebitCents: number; totalCreditCents: number }> {
  const structural = validateJournalEntryLines(input.lines, accounts);
  if (!structural.ok) return structural;

  const nonZeroLines = input.lines.filter((l) => l.debitCents > 0 || l.creditCents > 0);
  if (nonZeroLines.length < 2) {
    return { ok: false, error: 'A journal entry needs at least two non-zero lines to post.' };
  }

  const totalDebitCents = input.lines.reduce((sum, l) => sum + l.debitCents, 0);
  const totalCreditCents = input.lines.reduce((sum, l) => sum + l.creditCents, 0);
  if (totalDebitCents !== totalCreditCents) {
    return {
      ok: false,
      error: `Entry is not balanced: total debits ${totalDebitCents} ≠ total credits ${totalCreditCents}.`,
    };
  }

  const lockedPeriod = isDateInLockedPeriod(input.entryDate, fiscalPeriods);
  if (lockedPeriod) {
    return {
      ok: false,
      error: `Cannot post to ${input.entryDate}: fiscal period "${lockedPeriod.label}" is locked.`,
    };
  }

  return { ok: true, data: { totalDebitCents, totalCreditCents } };
}
