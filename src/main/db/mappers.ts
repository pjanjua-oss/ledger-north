import type { Selectable } from 'kysely';
import type { Bill, Contact, Account, CategoryRule, CompanyInfo, Employee, FiscalPeriod, GifiCode, JournalEntry, JournalEntryLine, PayrollRun, TaxCode } from '@shared/domain/types';
import type {
  AccountTable,
  BillTable,
  CategoryRuleTable,
  CompanyInfoTable,
  ContactTable,
  EmployeeTable,
  FiscalPeriodTable,
  GifiCodeTable,
  JournalEntryLineTable,
  JournalEntryTable,
  PayrollRunTable,
} from './schema';

function asTaxCode(value: string | null): TaxCode | null {
  return value === 'HST' || value === 'NonHST' || value === 'Manual' ? value : null;
}

export function mapAccountRow(row: Selectable<AccountTable>): Account {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    accountType: row.accountType,
    accountSubtype: row.accountSubtype,
    normalBalance: row.normalBalance,
    parentId: row.parentId,
    gifiCode: row.gifiCode,
    isActive: Boolean(row.isActive),
    isSystem: Boolean(row.isSystem),
    description: row.description,
  };
}

export function mapGifiCodeRow(row: Selectable<GifiCodeTable>): GifiCode {
  return {
    code: row.code,
    description: row.description,
    statementType: row.statementType,
    category: row.category,
    isCustom: Boolean(row.isCustom),
  };
}

export function mapJournalEntryLineRow(row: Selectable<JournalEntryLineTable>): JournalEntryLine {
  return {
    id: row.id,
    journalEntryId: row.journalEntryId,
    accountId: row.accountId,
    debitCents: row.debitCents,
    creditCents: row.creditCents,
    description: row.description,
    lineOrder: row.lineOrder,
    taxCode: asTaxCode(row.taxCode),
    manualHstCents: row.manualHstCents,
  };
}

export function mapCategoryRuleRow(row: Selectable<CategoryRuleTable>): CategoryRule {
  return {
    id: row.id,
    pattern: row.pattern,
    accountId: row.accountId,
    taxCode: asTaxCode(row.taxCode),
    priority: row.priority,
    isActive: Boolean(row.isActive),
  };
}

export function mapJournalEntryRow(row: Selectable<JournalEntryTable>, lines: JournalEntryLine[]): JournalEntry {
  return {
    id: row.id,
    entryDate: row.entryDate,
    memo: row.memo,
    reference: row.reference,
    status: row.status,
    createdAt: row.createdAt,
    postedAt: row.postedAt,
    lines,
  };
}

export function mapFiscalPeriodRow(row: Selectable<FiscalPeriodTable>): FiscalPeriod {
  return {
    id: row.id,
    periodStart: row.periodStart,
    periodEnd: row.periodEnd,
    label: row.label,
    isLocked: Boolean(row.isLocked),
    lockedAt: row.lockedAt,
  };
}

export function mapEmployeeRow(row: Selectable<EmployeeTable>): Employee {
  return {
    id: row.id,
    name: row.name,
    province: row.province,
    payType: row.payType,
    hourlyRateCents: row.hourlyRateCents,
    annualSalaryCents: row.annualSalaryCents,
    payPeriodsPerYear: row.payPeriodsPerYear,
    vacationPayRate: row.vacationPayRate,
    sinLastFour: row.sinLastFour,
    isActive: Boolean(row.isActive),
  };
}

export function mapPayrollRunRow(row: Selectable<PayrollRunTable>): PayrollRun {
  return {
    id: row.id,
    employeeId: row.employeeId,
    payPeriodStart: row.payPeriodStart,
    payPeriodEnd: row.payPeriodEnd,
    payDate: row.payDate,
    regularHours: row.regularHours,
    overtimeHours: row.overtimeHours,
    grossPayCents: row.grossPayCents,
    vacationPayCents: row.vacationPayCents,
    cpp1EmployeeCents: row.cpp1EmployeeCents,
    cpp1EmployerCents: row.cpp1EmployerCents,
    cpp2EmployeeCents: row.cpp2EmployeeCents,
    cpp2EmployerCents: row.cpp2EmployerCents,
    eiEmployeeCents: row.eiEmployeeCents,
    eiEmployerCents: row.eiEmployerCents,
    incomeTaxCents: row.incomeTaxCents,
    netPayCents: row.netPayCents,
    status: row.status,
    journalEntryId: row.journalEntryId,
  };
}

export function mapContactRow(row: Selectable<ContactTable>): Contact {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    notes: row.notes,
    isActive: Boolean(row.isActive),
  };
}

export function mapBillRow(row: Selectable<BillTable>): Bill {
  return {
    id: row.id,
    vendorId: row.vendorId,
    billDate: row.billDate,
    dueDate: row.dueDate,
    categoryAccountId: row.categoryAccountId,
    amountCents: row.amountCents,
    taxCode: asTaxCode(row.taxCode),
    manualHstCents: row.manualHstCents,
    memo: row.memo,
    status: row.status,
    billJournalEntryId: row.billJournalEntryId,
    paymentJournalEntryId: row.paymentJournalEntryId,
  };
}

export function mapCompanyInfoRow(row: Selectable<CompanyInfoTable>): CompanyInfo {
  return {
    legalName: row.legalName,
    displayName: row.displayName,
    fiscalYearEndMonth: row.fiscalYearEndMonth,
    fiscalYearEndDay: row.fiscalYearEndDay,
    baseCurrency: row.baseCurrency,
    businessNumber: row.businessNumber,
    businessType: row.businessType,
    hstQuickMethodEnabled: row.hstQuickMethodEnabled === 1,
    hstQuickMethodRate: row.hstQuickMethodRate,
    schemaVersion: 6,
  };
}
