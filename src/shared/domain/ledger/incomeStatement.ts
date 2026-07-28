import type { Account, JournalEntry } from '../types';
import { computeAccountBalances, filterEntriesByDateRange } from './computeAccountBalances';
import { buildSection, type Section } from './sectionHelpers';

export interface IncomeStatementResult {
  periodStart: string;
  periodEnd: string;
  comparativeStart?: string;
  comparativeEnd?: string;
  revenue: Section;
  expenses: Section;
  netIncomeCents: number;
  comparativeNetIncomeCents?: number;
}

export function incomeStatement(
  accounts: Account[],
  entries: JournalEntry[],
  periodStart: string,
  periodEnd: string,
  comparativeStart?: string,
  comparativeEnd?: string,
): IncomeStatementResult {
  const revenueAccounts = accounts.filter((a) => a.accountType === 'Revenue');
  const expenseAccounts = accounts.filter((a) => a.accountType === 'Expense');

  const periodEntries = filterEntriesByDateRange(entries, periodStart, periodEnd);
  const balances = computeAccountBalances(accounts, periodEntries);

  const comparativeBalances =
    comparativeStart && comparativeEnd
      ? computeAccountBalances(accounts, filterEntriesByDateRange(entries, comparativeStart, comparativeEnd))
      : undefined;

  const revenue = buildSection('Revenue', revenueAccounts, balances, comparativeBalances);
  const expenses = buildSection('Expenses', expenseAccounts, balances, comparativeBalances);

  const netIncomeCents = revenue.totalCents - expenses.totalCents;
  const comparativeNetIncomeCents =
    revenue.comparativeTotalCents !== undefined && expenses.comparativeTotalCents !== undefined
      ? revenue.comparativeTotalCents - expenses.comparativeTotalCents
      : undefined;

  return {
    periodStart,
    periodEnd,
    comparativeStart,
    comparativeEnd,
    revenue,
    expenses,
    netIncomeCents,
    comparativeNetIncomeCents,
  };
}
