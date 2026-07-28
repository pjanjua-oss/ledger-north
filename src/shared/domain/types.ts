export type AccountType = 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense';
export type NormalBalance = 'Debit' | 'Credit';
export type JournalEntryStatus = 'draft' | 'posted' | 'void';
export type GifiStatementType = 'BalanceSheet' | 'IncomeStatement';
/** Informational tag only — does not compute or split tax amounts. Lets an accountant flag a
 * line for GST/HST review/filing purposes (e.g. "this needs an ITC claim", "exempt supply"). */
export type TaxCode = 'HST' | 'NonHST' | 'Manual';

export function normalBalanceForType(type: AccountType): NormalBalance {
  return type === 'Asset' || type === 'Expense' ? 'Debit' : 'Credit';
}

export interface Account {
  id: number;
  code: string;
  name: string;
  accountType: AccountType;
  accountSubtype: string | null;
  normalBalance: NormalBalance;
  parentId: number | null;
  gifiCode: string | null;
  isActive: boolean;
  isSystem: boolean;
  description: string | null;
}

export interface GifiCode {
  code: string;
  description: string;
  statementType: GifiStatementType;
  category: string | null;
  isCustom: boolean;
}

export interface JournalEntryLine {
  id: number;
  journalEntryId: number;
  accountId: number;
  debitCents: number;
  creditCents: number;
  description: string | null;
  lineOrder: number;
  taxCode: TaxCode | null;
  /** For lines tagged 'Manual' — the HST amount the accountant calculated by hand from the
   * source invoice and entered/linked back to this transaction. Null until entered. */
  manualHstCents: number | null;
}

export interface JournalEntry {
  id: number;
  entryDate: string;
  memo: string | null;
  reference: string | null;
  status: JournalEntryStatus;
  createdAt: string;
  postedAt: string | null;
  lines: JournalEntryLine[];
}

export interface NewJournalEntryLineInput {
  accountId: number;
  debitCents: number;
  creditCents: number;
  description?: string | null;
  taxCode?: TaxCode | null;
  /** Only meaningful when taxCode is 'Manual' — lets the accountant enter the real HST amount
   * immediately instead of doing it later in the Manual HST Input tab. */
  manualHstCents?: number | null;
}

export interface NewJournalEntryInput {
  entryDate: string;
  memo?: string | null;
  reference?: string | null;
  lines: NewJournalEntryLineInput[];
}

export interface FiscalPeriod {
  id: number;
  periodStart: string;
  periodEnd: string;
  label: string;
  isLocked: boolean;
  lockedAt: string | null;
}

export interface CompanyInfo {
  legalName: string;
  displayName: string | null;
  fiscalYearEndMonth: number;
  fiscalYearEndDay: number;
  baseCurrency: string;
  businessNumber: string | null;
  businessType: string | null;
  hstQuickMethodEnabled: boolean;
  hstQuickMethodRate: number | null;
  schemaVersion: number;
}

export interface CategoryRule {
  id: number;
  /** Case-insensitive substring matched against a transaction description. */
  pattern: string;
  accountId: number;
  taxCode: TaxCode | null;
  priority: number;
  isActive: boolean;
}

/** Result shape returned across the IPC boundary — errors never throw across it. */
export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export type HstFilingFrequency = 'Monthly' | 'Quarterly' | 'Annually' | 'None';

/**
 * A practice-wide client entry, stored outside any single company file (in the app's userData
 * folder) since a company's own SQLite file only knows about itself, never about siblings.
 */
export interface ClientRecord {
  id: string;
  clientName: string;
  phone: string | null;
  email: string | null;
  companyFilePath: string | null;
  fiscalYearEndMonth: number;
  fiscalYearEndDay: number;
  hstFilingFrequency: HstFilingFrequency;
  notes: string;
  createdAt: string;
}

/** A user-created, checkable reminder — separate from the auto-computed tax/HST/year-end
 * deadlines, which are derived fresh from ClientRecord fields rather than stored. */
export interface ReminderRecord {
  id: string;
  clientId: string | null;
  title: string;
  dueDate: string;
  completed: boolean;
  notes: string;
  createdAt: string;
}

export type AppointmentUrgency = 'urgent' | 'normal' | 'mild';

/** A scheduled client meeting/appointment — distinct from ReminderRecord (a dateless-time,
 * checkable to-do): appointments carry a specific time, a duration, an urgency color, and can be
 * snoozed (deferred without being marked done). */
export interface AppointmentRecord {
  id: string;
  clientId: string | null;
  title: string;
  date: string;
  time: string;
  durationMinutes: number;
  urgency: AppointmentUrgency;
  notes: string;
  completed: boolean;
  /** ISO datetime; while in the future, this appointment is excluded from "due now" reminders. */
  snoozedUntil: string | null;
  createdAt: string;
}

export type PayType = 'Hourly' | 'Salary';

export interface Employee {
  id: number;
  name: string;
  province: string;
  payType: PayType;
  hourlyRateCents: number | null;
  annualSalaryCents: number | null;
  payPeriodsPerYear: number;
  vacationPayRate: number;
  sinLastFour: string | null;
  isActive: boolean;
}

export interface Contact {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  notes: string | null;
  isActive: boolean;
}

export type BillStatus = 'unpaid' | 'paid';

export interface Bill {
  id: number;
  vendorId: number;
  billDate: string;
  dueDate: string;
  categoryAccountId: number;
  amountCents: number;
  taxCode: TaxCode | null;
  manualHstCents: number | null;
  memo: string | null;
  status: BillStatus;
  billJournalEntryId: number | null;
  paymentJournalEntryId: number | null;
}

export type PayrollRunStatus = 'draft' | 'posted';

export interface PayrollRun {
  id: number;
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
  status: PayrollRunStatus;
  journalEntryId: number | null;
}
