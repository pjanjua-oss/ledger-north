import type { Account, GifiCode, JournalEntry } from '../types';
import { computeAccountBalances, filterEntriesByDateRange } from './computeAccountBalances';

export interface GifiExportRow {
  gifiCode: string;
  description: string;
  statementType: string;
  amountCents: number;
  accounts: { account: Account; amountCents: number }[];
}

export interface GifiExportResult {
  asOfDate: string;
  rows: GifiExportRow[];
  /** Accounts with a non-zero balance but no GIFI code assigned — must be resolved before filing. */
  unmappedAccounts: Account[];
}

export function gifiExport(
  accounts: Account[],
  entries: JournalEntry[],
  gifiCodes: GifiCode[],
  asOfDate: string,
): GifiExportResult {
  const filtered = filterEntriesByDateRange(entries, undefined, asOfDate);
  const balances = computeAccountBalances(accounts, filtered);
  const gifiByCode = new Map(gifiCodes.map((g) => [g.code, g]));

  const rowsByCode = new Map<string, GifiExportRow>();
  const unmappedAccounts: Account[] = [];

  for (const account of accounts) {
    const bal = balances.get(account.id)?.balanceCents ?? 0;
    if (bal === 0) continue;

    if (!account.gifiCode) {
      unmappedAccounts.push(account);
      continue;
    }

    let row = rowsByCode.get(account.gifiCode);
    if (!row) {
      const gifi = gifiByCode.get(account.gifiCode);
      row = {
        gifiCode: account.gifiCode,
        description: gifi?.description ?? '(unrecognized GIFI code)',
        statementType: gifi?.statementType ?? 'Unknown',
        amountCents: 0,
        accounts: [],
      };
      rowsByCode.set(account.gifiCode, row);
    }
    row.amountCents += bal;
    row.accounts.push({ account, amountCents: bal });
  }

  const rows = Array.from(rowsByCode.values()).sort((a, b) => a.gifiCode.localeCompare(b.gifiCode));
  unmappedAccounts.sort((a, b) => a.code.localeCompare(b.code));

  return { asOfDate, rows, unmappedAccounts };
}
