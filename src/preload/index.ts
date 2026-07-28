import { contextBridge, ipcRenderer } from 'electron';
import type { Account, AppointmentRecord, Bill, CategoryRule, ClientRecord, CompanyInfo, Contact, Employee, FiscalPeriod, GifiCode, JournalEntry, PayrollRun, ReminderRecord, Result } from '@shared/domain/types';
import type { PayCalculationResult } from '@shared/domain/payroll/calculatePay';
import type { TrialBalanceResult } from '@shared/domain/ledger/trialBalance';
import type { GeneralLedgerResult } from '@shared/domain/ledger/generalLedger';
import type { IncomeStatementResult } from '@shared/domain/ledger/incomeStatement';
import type { BalanceSheetResult } from '@shared/domain/ledger/balanceSheet';
import type { GifiExportResult } from '@shared/domain/ledger/gifiExport';
import type { ProjectionResult } from '@shared/domain/ledger/projections';
import type { HstSummaryResult } from '@shared/domain/ledger/hstSummary';

function invoke<TResult>(channel: string) {
  return (...args: unknown[]): Promise<Result<TResult>> => ipcRenderer.invoke(channel, ...args);
}

export interface CoaTemplateSummary {
  id: string;
  label: string;
  description: string;
}

type CompanyOpenResult = { opened: false } | { opened: true; filePath: string; company: CompanyInfo };
type CompanyCreateResult = { created: false } | { created: true; filePath: string; company: CompanyInfo };
type CompanySaveAsResult = { saved: false } | { saved: true; filePath: string; company: CompanyInfo };
type GifiExportCsvResult = { saved: false } | { saved: true; filePath: string };
type ReadCsvFileResult = { loaded: false } | { loaded: true; fileName: string; content: string };
type ReadIifFileResult = { loaded: false } | { loaded: true; fileName: string; content: string };
export interface YtdPaystubTotals {
  grossPayCents: number;
  cppEmployeeCents: number;
  eiEmployeeCents: number;
  incomeTaxCents: number;
  netPayCents: number;
}
export interface PaystubData {
  run: PayrollRun;
  employee: Employee;
  company: CompanyInfo;
  ytdThroughThisRun: YtdPaystubTotals;
}
export type CompanyChangedEvent = { opened: false; filePath: null; company: null } | { opened: true; filePath: string; company: CompanyInfo };
export interface LicenseStatus {
  licensed: boolean;
  customer?: string;
  expires?: string | null;
  error?: string;
}
export type UpdaterStatus =
  | { state: 'checking' }
  | { state: 'available'; version: string }
  | { state: 'not-available' }
  | { state: 'downloading'; percent: number }
  | { state: 'downloaded'; version: string }
  | { state: 'error'; message: string };

function subscribe<TPayload>(channel: string) {
  return (callback: (payload: TPayload) => void): (() => void) => {
    const listener = (_event: unknown, payload: TPayload) => callback(payload);
    ipcRenderer.on(channel, listener);
    return () => ipcRenderer.removeListener(channel, listener);
  };
}

const api = {
  license: {
    status: invoke<LicenseStatus>('license:status'),
    activate: invoke<LicenseStatus>('license:activate'),
  },
  company: {
    get: invoke<CompanyInfo>('company:get'),
    update: invoke<CompanyInfo>('company:update'),
    create: invoke<CompanyCreateResult>('company:create'),
    open: invoke<CompanyOpenResult>('company:open'),
    listRecent: invoke<string[]>('company:listRecent'),
    saveAs: invoke<CompanySaveAsResult>('company:saveAs'),
  },
  fiscalPeriods: {
    list: invoke<FiscalPeriod[]>('fiscalPeriods:list'),
    create: invoke<FiscalPeriod>('fiscalPeriods:create'),
    lock: invoke<FiscalPeriod>('fiscalPeriods:lock'),
    unlock: invoke<FiscalPeriod>('fiscalPeriods:unlock'),
  },
  accounts: {
    list: invoke<Account[]>('accounts:list'),
    get: invoke<Account>('accounts:get'),
    create: invoke<Account>('accounts:create'),
    update: invoke<Account>('accounts:update'),
    deactivate: invoke<Account>('accounts:deactivate'),
    seedFromTemplate: invoke<Account[]>('accounts:seedFromTemplate'),
    listTemplates: invoke<CoaTemplateSummary[]>('accounts:listTemplates'),
  },
  gifi: {
    list: invoke<GifiCode[]>('gifi:list'),
    get: invoke<GifiCode>('gifi:get'),
    createCustom: invoke<GifiCode>('gifi:createCustom'),
    update: invoke<GifiCode>('gifi:update'),
  },
  journal: {
    list: invoke<JournalEntry[]>('journal:list'),
    get: invoke<JournalEntry>('journal:get'),
    create: invoke<JournalEntry>('journal:create'),
    post: invoke<JournalEntry>('journal:post'),
    update: invoke<JournalEntry>('journal:update'),
    void: invoke<JournalEntry>('journal:void'),
    delete: invoke<{ deleted: true }>('journal:delete'),
    setManualHst: invoke<JournalEntry>('journal:setManualHst'),
    setLineTaxCode: invoke<JournalEntry>('journal:setLineTaxCode'),
  },
  reports: {
    trialBalance: invoke<TrialBalanceResult>('reports:trialBalance'),
    generalLedger: invoke<GeneralLedgerResult>('reports:generalLedger'),
    incomeStatement: invoke<IncomeStatementResult>('reports:incomeStatement'),
    balanceSheet: invoke<BalanceSheetResult>('reports:balanceSheet'),
    gifiExport: invoke<GifiExportResult>('reports:gifiExport'),
    gifiExportCsv: invoke<GifiExportCsvResult>('reports:gifiExportCsv'),
    projections: invoke<ProjectionResult>('reports:projections'),
    hstSummary: invoke<HstSummaryResult>('reports:hstSummary'),
  },
  categoryRules: {
    list: invoke<CategoryRule[]>('categoryRules:list'),
    create: invoke<CategoryRule>('categoryRules:create'),
    update: invoke<CategoryRule>('categoryRules:update'),
    delete: invoke<{ deleted: true }>('categoryRules:delete'),
  },
  bankImport: {
    readCsvFile: invoke<ReadCsvFileResult>('bankImport:readCsvFile'),
  },
  qbImport: {
    readIifFile: invoke<ReadIifFileResult>('qbImport:readIifFile'),
  },
  clients: {
    list: invoke<ClientRecord[]>('clients:list'),
    save: invoke<ClientRecord>('clients:save'),
    delete: invoke<{ deleted: true }>('clients:delete'),
  },
  reminders: {
    list: invoke<ReminderRecord[]>('reminders:list'),
    save: invoke<ReminderRecord>('reminders:save'),
    delete: invoke<{ deleted: true }>('reminders:delete'),
  },
  appointments: {
    list: invoke<AppointmentRecord[]>('appointments:list'),
    save: invoke<AppointmentRecord>('appointments:save'),
    delete: invoke<{ deleted: true }>('appointments:delete'),
    snooze: invoke<AppointmentRecord>('appointments:snooze'),
  },
  employees: {
    list: invoke<Employee[]>('employees:list'),
    get: invoke<Employee>('employees:get'),
    create: invoke<Employee>('employees:create'),
    update: invoke<Employee>('employees:update'),
    deactivate: invoke<Employee>('employees:deactivate'),
  },
  payrollRuns: {
    list: invoke<PayrollRun[]>('payrollRuns:list'),
    get: invoke<PayrollRun>('payrollRuns:get'),
    calculate: invoke<PayCalculationResult>('payrollRuns:calculate'),
    create: invoke<PayrollRun>('payrollRuns:create'),
    post: invoke<PayrollRun>('payrollRuns:post'),
    delete: invoke<{ deleted: true }>('payrollRuns:delete'),
    getPaystub: invoke<PaystubData>('payrollRuns:getPaystub'),
  },
  customers: {
    list: invoke<Contact[]>('customers:list'),
    save: invoke<Contact>('customers:save'),
    deactivate: invoke<Contact>('customers:deactivate'),
  },
  vendors: {
    list: invoke<Contact[]>('vendors:list'),
    save: invoke<Contact>('vendors:save'),
    deactivate: invoke<Contact>('vendors:deactivate'),
  },
  bills: {
    list: invoke<Bill[]>('bills:list'),
    get: invoke<Bill>('bills:get'),
    create: invoke<Bill>('bills:create'),
    pay: invoke<Bill>('bills:pay'),
    delete: invoke<{ deleted: true }>('bills:delete'),
  },
  forms: {
    generatePdf: invoke<{ saved: false } | { saved: true; filePath: string }>('forms:generatePdf'),
    emailViaOutlook: invoke<{ sent: true }>('forms:emailViaOutlook'),
    saveToDownloads: invoke<{ filePath: string }>('forms:saveToDownloads'),
  },
  events: {
    onCompanyChanged: subscribe<CompanyChangedEvent>('company:changed'),
    onTriggerNewCompany: subscribe<void>('menu:triggerNewCompany'),
  },
  updater: {
    checkForUpdates: invoke<void>('updater:checkForUpdates'),
    quitAndInstall: invoke<void>('updater:quitAndInstall'),
    onStatus: subscribe<UpdaterStatus>('updater:status'),
  },
};

export type PreloadApi = typeof api;

contextBridge.exposeInMainWorld('api', api);
