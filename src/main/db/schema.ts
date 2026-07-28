import Database from 'better-sqlite3';
import { Kysely, SqliteDialect, CamelCasePlugin, type Generated } from 'kysely';

// CamelCasePlugin translates camelCase identifiers here to snake_case SQL (table + column names),
// so every table/column below is declared camelCase even though the actual .sql migrations use
// snake_case — that mapping is what the plugin exists to do.
//
// `Generated<T>` marks columns the database fills in when omitted from an insert (autoincrement
// ids, DEFAULT (datetime('now')) timestamps) so they're optional on insert but always present
// on select — use the `Selectable<...>` / `Insertable<...>` helpers when typing rows elsewhere.

export interface CompanyInfoTable {
  id: number; // singleton row, always explicitly inserted as 1
  legalName: string;
  displayName: string | null;
  fiscalYearEndMonth: number;
  fiscalYearEndDay: number;
  baseCurrency: string;
  businessNumber: string | null;
  businessType: string | null;
  hstQuickMethodEnabled: Generated<number>;
  hstQuickMethodRate: Generated<number | null>;
  createdAt: Generated<string>;
}

export interface GifiCodeTable {
  code: string; // explicit PK, not generated
  description: string;
  statementType: 'BalanceSheet' | 'IncomeStatement';
  category: string | null;
  isCustom: number;
  createdAt: Generated<string>;
}

export interface AccountTable {
  id: Generated<number>;
  code: string;
  name: string;
  accountType: 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense';
  accountSubtype: string | null;
  normalBalance: 'Debit' | 'Credit';
  parentId: number | null;
  gifiCode: string | null;
  isActive: number;
  isSystem: number;
  description: string | null;
  createdAt: Generated<string>;
}

export interface JournalEntryTable {
  id: Generated<number>;
  entryDate: string;
  memo: string | null;
  reference: string | null;
  status: 'draft' | 'posted' | 'void';
  createdAt: Generated<string>;
  postedAt: string | null;
  createdBy: string | null;
}

export interface JournalEntryLineTable {
  id: Generated<number>;
  journalEntryId: number;
  accountId: number;
  debitCents: number;
  creditCents: number;
  description: string | null;
  lineOrder: number;
  taxCode: string | null;
  manualHstCents: number | null;
}

export interface CategoryRuleTable {
  id: Generated<number>;
  pattern: string;
  accountId: number;
  taxCode: string | null;
  priority: number;
  isActive: number;
  createdAt: Generated<string>;
}

export interface FiscalPeriodTable {
  id: Generated<number>;
  periodStart: string;
  periodEnd: string;
  label: string;
  isLocked: number;
  lockedAt: string | null;
}

export interface EmployeeTable {
  id: Generated<number>;
  name: string;
  province: string;
  payType: 'Hourly' | 'Salary';
  hourlyRateCents: number | null;
  annualSalaryCents: number | null;
  payPeriodsPerYear: number;
  vacationPayRate: number;
  sinLastFour: string | null;
  isActive: number;
  createdAt: Generated<string>;
}

export interface PayrollRunTable {
  id: Generated<number>;
  employeeId: number;
  payPeriodStart: string;
  payPeriodEnd: string;
  payDate: string;
  regularHours: number | null;
  overtimeHours: number | null;
  grossPayCents: number;
  vacationPayCents: number;
  cpp1EmployeeCents: number;
  cpp1EmployerCents: number;
  cpp2EmployeeCents: number;
  cpp2EmployerCents: number;
  eiEmployeeCents: number;
  eiEmployerCents: number;
  incomeTaxCents: number;
  netPayCents: number;
  status: 'draft' | 'posted';
  journalEntryId: number | null;
  createdAt: Generated<string>;
}

export interface ContactTable {
  id: Generated<number>;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  notes: string | null;
  isActive: number;
  createdAt: Generated<string>;
}

export interface BillTable {
  id: Generated<number>;
  vendorId: number;
  billDate: string;
  dueDate: string;
  categoryAccountId: number;
  amountCents: number;
  taxCode: string | null;
  manualHstCents: number | null;
  memo: string | null;
  status: 'unpaid' | 'paid';
  billJournalEntryId: number | null;
  paymentJournalEntryId: number | null;
  createdAt: Generated<string>;
}

export interface DatabaseSchema {
  companyInfo: CompanyInfoTable;
  gifiCodes: GifiCodeTable;
  accounts: AccountTable;
  journalEntries: JournalEntryTable;
  journalEntryLines: JournalEntryLineTable;
  fiscalPeriods: FiscalPeriodTable;
  categoryRules: CategoryRuleTable;
  employees: EmployeeTable;
  payrollRuns: PayrollRunTable;
  customers: ContactTable;
  vendors: ContactTable;
  bills: BillTable;
}

export type AppDb = Kysely<DatabaseSchema>;

export function createKysely(sqlite: Database.Database): AppDb {
  return new Kysely<DatabaseSchema>({
    dialect: new SqliteDialect({ database: sqlite }),
    plugins: [new CamelCasePlugin()],
  });
}
