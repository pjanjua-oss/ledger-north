import { create } from 'zustand';

export type ReportKind =
  | 'trialBalance'
  | 'generalLedger'
  | 'incomeStatement'
  | 'balanceSheet'
  | 'gifiExport'
  | 'projections'
  | 'hstSummary'
  | 'hstReconciliation'
  | 'manualHstInput'
  | 'hstQuickMethod';

export type QuickEntryType = 'expense' | 'income' | 'transfer';

export type View =
  | { kind: 'welcome' }
  | { kind: 'dashboard' }
  | { kind: 'chartOfAccounts' }
  | { kind: 'journalList' }
  | { kind: 'journalForm'; id: number | 'new' }
  | { kind: 'quickEntry'; type: QuickEntryType }
  | { kind: 'bankImport' }
  | { kind: 'report'; report: ReportKind }
  | { kind: 'hstCentre' }
  | { kind: 'reportsHub' }
  | { kind: 'companySettings' }
  | { kind: 'clientHub' }
  | { kind: 'payroll' }
  | { kind: 'customers' }
  | { kind: 'vendors' }
  | { kind: 'purchases' }
  | { kind: 'paystub'; runId: number }
  | { kind: 'forms' }
  | { kind: 'calendar' }
  | { kind: 'qbImport' };

interface UiState {
  view: View;
  companyPath: string | null;
  companyLegalName: string | null;
  showNewCompanyModal: boolean;
  setView: (view: View) => void;
  setCompany: (companyPath: string | null, legalName: string | null) => void;
  setShowNewCompanyModal: (show: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  view: { kind: 'welcome' },
  companyPath: null,
  companyLegalName: null,
  showNewCompanyModal: false,
  setView: (view) => set({ view }),
  setCompany: (companyPath, legalName) =>
    set({ companyPath, companyLegalName: legalName, view: companyPath ? { kind: 'dashboard' } : { kind: 'welcome' } }),
  setShowNewCompanyModal: (show) => set({ showNewCompanyModal: show }),
}));
