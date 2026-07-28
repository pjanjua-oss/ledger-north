import { dialog, type BrowserWindow } from 'electron';
import fs from 'node:fs';
import {
  balanceSheetQuerySchema,
  generalLedgerQuerySchema,
  gifiExportQuerySchema,
  hstSummaryQuerySchema,
  incomeStatementQuerySchema,
  projectionsQuerySchema,
  trialBalanceQuerySchema,
} from '@shared/validation/schemas';
import { trialBalance } from '@shared/domain/ledger/trialBalance';
import { generalLedger } from '@shared/domain/ledger/generalLedger';
import { incomeStatement } from '@shared/domain/ledger/incomeStatement';
import { balanceSheet } from '@shared/domain/ledger/balanceSheet';
import { gifiExport } from '@shared/domain/ledger/gifiExport';
import { computeMonthlyProjection } from '@shared/domain/ledger/projections';
import { computeHstSummary } from '@shared/domain/ledger/hstSummary';
import { getCurrentDb } from '../companyFile';
import { getAllAccounts, getAllGifiCodes, getAllJournalEntriesWithLines } from '../db/queries';

export async function reportsTrialBalance(input: unknown) {
  const { asOfDate } = trialBalanceQuerySchema.parse(input);
  const db = getCurrentDb();
  const [accounts, entries] = await Promise.all([getAllAccounts(db), getAllJournalEntriesWithLines(db)]);
  return trialBalance(accounts, entries, asOfDate);
}

export async function reportsGeneralLedger(input: unknown) {
  const { accountId, dateFrom, dateTo } = generalLedgerQuerySchema.parse(input);
  const db = getCurrentDb();
  const [accounts, entries] = await Promise.all([getAllAccounts(db), getAllJournalEntriesWithLines(db)]);
  const account = accounts.find((a) => a.id === accountId);
  if (!account) throw new Error(`Account ${accountId} not found.`);
  return generalLedger(account, entries, dateFrom, dateTo);
}

export async function reportsIncomeStatement(input: unknown) {
  const { periodStart, periodEnd, comparativeStart, comparativeEnd } = incomeStatementQuerySchema.parse(input);
  const db = getCurrentDb();
  const [accounts, entries] = await Promise.all([getAllAccounts(db), getAllJournalEntriesWithLines(db)]);
  return incomeStatement(
    accounts,
    entries,
    periodStart,
    periodEnd,
    comparativeStart ?? undefined,
    comparativeEnd ?? undefined,
  );
}

export async function reportsBalanceSheet(input: unknown) {
  const { asOfDate, comparativeDate } = balanceSheetQuerySchema.parse(input);
  const db = getCurrentDb();
  const [accounts, entries] = await Promise.all([getAllAccounts(db), getAllJournalEntriesWithLines(db)]);
  return balanceSheet(accounts, entries, asOfDate, comparativeDate ?? undefined);
}

export async function reportsGifiExport(input: unknown) {
  const { asOfDate } = gifiExportQuerySchema.parse(input);
  const db = getCurrentDb();
  const [accounts, entries, gifiCodes] = await Promise.all([
    getAllAccounts(db),
    getAllJournalEntriesWithLines(db),
    getAllGifiCodes(db),
  ]);
  return gifiExport(accounts, entries, gifiCodes, asOfDate);
}

export async function reportsProjections(input: unknown) {
  const { asOfDate, monthsOfHistory, monthsToProject } = projectionsQuerySchema.parse(input);
  const db = getCurrentDb();
  const [accounts, entries] = await Promise.all([getAllAccounts(db), getAllJournalEntriesWithLines(db)]);
  return computeMonthlyProjection(accounts, entries, asOfDate, monthsOfHistory, monthsToProject);
}

export async function reportsHstSummary(input: unknown) {
  const { periodStart, periodEnd } = hstSummaryQuerySchema.parse(input);
  const db = getCurrentDb();
  const [accounts, entries] = await Promise.all([getAllAccounts(db), getAllJournalEntriesWithLines(db)]);
  return computeHstSummary(accounts, entries, periodStart, periodEnd);
}

export async function reportsGifiExportCsv(window: BrowserWindow, input: unknown) {
  const result = await reportsGifiExport(input);

  const lines = ['GIFI Code,Description,Statement Type,Amount'];
  for (const row of result.rows) {
    lines.push(`${row.gifiCode},"${row.description.replace(/"/g, '""')}",${row.statementType},${(row.amountCents / 100).toFixed(2)}`);
  }
  if (result.unmappedAccounts.length > 0) {
    lines.push('');
    lines.push('Unmapped accounts (no GIFI code assigned):');
    lines.push('Account Code,Account Name');
    for (const account of result.unmappedAccounts) {
      lines.push(`${account.code},"${account.name.replace(/"/g, '""')}"`);
    }
  }
  const csv = lines.join('\r\n');

  const saveResult = await dialog.showSaveDialog(window, {
    title: 'Export GIFI Mapping',
    defaultPath: `gifi-export-${result.asOfDate}.csv`,
    filters: [{ name: 'CSV', extensions: ['csv'] }],
  });
  if (saveResult.canceled || !saveResult.filePath) return { saved: false as const };

  fs.writeFileSync(saveResult.filePath, csv, 'utf-8');
  return { saved: true as const, filePath: saveResult.filePath };
}
