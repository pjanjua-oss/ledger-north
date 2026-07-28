import type { Account } from '../types';
import type { AccountBalance } from './computeAccountBalances';

export interface SectionLine {
  account: Account;
  amountCents: number;
  comparativeAmountCents?: number;
}

export interface Section {
  label: string;
  lines: SectionLine[];
  totalCents: number;
  comparativeTotalCents?: number;
}

/** Builds a report section (e.g. Assets, Revenue) from account balances, skipping zero-balance accounts. */
export function buildSection(
  label: string,
  accounts: Account[],
  balances: Map<number, AccountBalance>,
  comparativeBalances?: Map<number, AccountBalance>,
): Section {
  const lines: SectionLine[] = [];
  let totalCents = 0;
  let comparativeTotalCents = comparativeBalances ? 0 : undefined;

  for (const account of accounts) {
    const amountCents = balances.get(account.id)?.balanceCents ?? 0;
    const comparativeAmountCents = comparativeBalances
      ? comparativeBalances.get(account.id)?.balanceCents ?? 0
      : undefined;
    if (amountCents === 0 && (comparativeAmountCents ?? 0) === 0) continue;
    lines.push({ account, amountCents, comparativeAmountCents });
    totalCents += amountCents;
    if (comparativeTotalCents !== undefined) comparativeTotalCents += comparativeAmountCents ?? 0;
  }

  lines.sort((a, b) => a.account.code.localeCompare(b.account.code));
  return { label, lines, totalCents, comparativeTotalCents };
}
