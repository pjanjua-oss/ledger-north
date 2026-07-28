import type { Account, Bill, Contact, Employee, FiscalPeriod, GifiCode, JournalEntry, JournalEntryLine, PayrollRun } from '@shared/domain/types';
import type { PayrollYtdTotals } from '@shared/domain/payroll/calculatePay';
import type { AppDb } from './schema';
import {
  mapAccountRow,
  mapBillRow,
  mapContactRow,
  mapEmployeeRow,
  mapFiscalPeriodRow,
  mapGifiCodeRow,
  mapJournalEntryLineRow,
  mapJournalEntryRow,
  mapPayrollRunRow,
} from './mappers';

export async function getAllAccounts(db: AppDb): Promise<Account[]> {
  const rows = await db.selectFrom('accounts').selectAll().orderBy('code').execute();
  return rows.map(mapAccountRow);
}

export async function getAllGifiCodes(db: AppDb): Promise<GifiCode[]> {
  const rows = await db.selectFrom('gifiCodes').selectAll().orderBy('code').execute();
  return rows.map(mapGifiCodeRow);
}

export async function getAllFiscalPeriods(db: AppDb): Promise<FiscalPeriod[]> {
  const rows = await db.selectFrom('fiscalPeriods').selectAll().orderBy('periodStart').execute();
  return rows.map(mapFiscalPeriodRow);
}

/**
 * Loads every journal entry with its lines attached. Report generation (trial balance, GL,
 * income statement, balance sheet, GIFI export) all run against this same in-memory snapshot,
 * so a screen and its CSV export can never disagree.
 */
export async function getAllJournalEntriesWithLines(db: AppDb): Promise<JournalEntry[]> {
  const entryRows = await db.selectFrom('journalEntries').selectAll().orderBy('entryDate').execute();
  const lineRows = await db.selectFrom('journalEntryLines').selectAll().orderBy('lineOrder').execute();

  const linesByEntry = new Map<number, JournalEntryLine[]>();
  for (const lineRow of lineRows) {
    const list = linesByEntry.get(lineRow.journalEntryId) ?? [];
    list.push(mapJournalEntryLineRow(lineRow));
    linesByEntry.set(lineRow.journalEntryId, list);
  }

  return entryRows.map((row) => mapJournalEntryRow(row, linesByEntry.get(row.id) ?? []));
}

export async function getJournalEntryById(db: AppDb, id: number): Promise<JournalEntry | undefined> {
  const entryRow = await db.selectFrom('journalEntries').selectAll().where('id', '=', id).executeTakeFirst();
  if (!entryRow) return undefined;
  const lineRows = await db
    .selectFrom('journalEntryLines')
    .selectAll()
    .where('journalEntryId', '=', id)
    .orderBy('lineOrder')
    .execute();
  return mapJournalEntryRow(entryRow, lineRows.map(mapJournalEntryLineRow));
}

export async function getAllEmployees(db: AppDb): Promise<Employee[]> {
  const rows = await db.selectFrom('employees').selectAll().orderBy('name').execute();
  return rows.map(mapEmployeeRow);
}

export async function getEmployeeById(db: AppDb, id: number): Promise<Employee | undefined> {
  const row = await db.selectFrom('employees').selectAll().where('id', '=', id).executeTakeFirst();
  return row ? mapEmployeeRow(row) : undefined;
}

export async function getAllPayrollRuns(db: AppDb, employeeId?: number): Promise<PayrollRun[]> {
  let query = db.selectFrom('payrollRuns').selectAll().orderBy('payDate', 'desc').orderBy('id', 'desc');
  if (employeeId !== undefined) query = query.where('employeeId', '=', employeeId);
  const rows = await query.execute();
  return rows.map(mapPayrollRunRow);
}

export async function getPayrollRunById(db: AppDb, id: number): Promise<PayrollRun | undefined> {
  const row = await db.selectFrom('payrollRuns').selectAll().where('id', '=', id).executeTakeFirst();
  return row ? mapPayrollRunRow(row) : undefined;
}

/**
 * Sums every POSTED pay run for this employee earlier in the same calendar year, so a new run's
 * CPP/EI calculation correctly tapers off near the annual maximums instead of restarting from
 * zero on every pay period. Draft runs are excluded since they may still be edited or discarded.
 */
export async function getYtdPayrollTotals(db: AppDb, employeeId: number, payPeriodStart: string): Promise<PayrollYtdTotals> {
  const year = payPeriodStart.slice(0, 4);
  const rows = await db
    .selectFrom('payrollRuns')
    .select(['grossPayCents', 'vacationPayCents', 'cpp1EmployeeCents', 'cpp2EmployeeCents', 'eiEmployeeCents'])
    .where('employeeId', '=', employeeId)
    .where('status', '=', 'posted')
    .where('payPeriodStart', '>=', `${year}-01-01`)
    .where('payPeriodStart', '<', payPeriodStart)
    .execute();

  return rows.reduce<PayrollYtdTotals>(
    (acc, row) => ({
      pensionableInsurableEarningsCents: acc.pensionableInsurableEarningsCents + row.grossPayCents + row.vacationPayCents,
      cpp1EmployeeCents: acc.cpp1EmployeeCents + row.cpp1EmployeeCents,
      cpp2EmployeeCents: acc.cpp2EmployeeCents + row.cpp2EmployeeCents,
      eiEmployeeCents: acc.eiEmployeeCents + row.eiEmployeeCents,
    }),
    { pensionableInsurableEarningsCents: 0, cpp1EmployeeCents: 0, cpp2EmployeeCents: 0, eiEmployeeCents: 0 },
  );
}

export async function getAllCustomers(db: AppDb): Promise<Contact[]> {
  const rows = await db.selectFrom('customers').selectAll().orderBy('name').execute();
  return rows.map(mapContactRow);
}

export async function getAllVendors(db: AppDb): Promise<Contact[]> {
  const rows = await db.selectFrom('vendors').selectAll().orderBy('name').execute();
  return rows.map(mapContactRow);
}

export async function getAllBills(db: AppDb): Promise<Bill[]> {
  const rows = await db.selectFrom('bills').selectAll().orderBy('billDate', 'desc').orderBy('id', 'desc').execute();
  return rows.map(mapBillRow);
}

export async function getBillById(db: AppDb, id: number): Promise<Bill | undefined> {
  const row = await db.selectFrom('bills').selectAll().where('id', '=', id).executeTakeFirst();
  return row ? mapBillRow(row) : undefined;
}

export interface YtdPaystubTotals {
  grossPayCents: number;
  cppEmployeeCents: number;
  eiEmployeeCents: number;
  incomeTaxCents: number;
  netPayCents: number;
}

/** Year-to-date totals for the paystub's YTD column — accumulated by PAY DATE (not period-start),
 * matching how a real paystub's YTD figures build up, and covering fields calculatePay's own
 * PayrollYtdTotals doesn't track (income tax, net pay). */
export async function getYtdPaystubTotals(db: AppDb, employeeId: number, throughPayDate: string): Promise<YtdPaystubTotals> {
  const year = throughPayDate.slice(0, 4);
  const rows = await db
    .selectFrom('payrollRuns')
    .select(['grossPayCents', 'vacationPayCents', 'cpp1EmployeeCents', 'cpp2EmployeeCents', 'eiEmployeeCents', 'incomeTaxCents', 'netPayCents'])
    .where('employeeId', '=', employeeId)
    .where('status', '=', 'posted')
    .where('payDate', '>=', `${year}-01-01`)
    .where('payDate', '<=', throughPayDate)
    .execute();

  return rows.reduce<YtdPaystubTotals>(
    (acc, r) => ({
      grossPayCents: acc.grossPayCents + r.grossPayCents + r.vacationPayCents,
      cppEmployeeCents: acc.cppEmployeeCents + r.cpp1EmployeeCents + r.cpp2EmployeeCents,
      eiEmployeeCents: acc.eiEmployeeCents + r.eiEmployeeCents,
      incomeTaxCents: acc.incomeTaxCents + r.incomeTaxCents,
      netPayCents: acc.netPayCents + r.netPayCents,
    }),
    { grossPayCents: 0, cppEmployeeCents: 0, eiEmployeeCents: 0, incomeTaxCents: 0, netPayCents: 0 },
  );
}
