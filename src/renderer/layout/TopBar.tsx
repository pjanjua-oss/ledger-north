import { useUiStore } from '../app/store/uiStore';

const TITLES: Record<string, string> = {
  welcome: 'Welcome',
  dashboard: 'Dashboard',
  chartOfAccounts: 'Chart of Accounts',
  journalList: 'Journal Entries',
  journalForm: 'Journal Entry',
  quickEntry: 'Quick Entry',
  bankImport: 'Banking',
  companySettings: 'Settings',
  hstCentre: 'HST Centre',
  reportsHub: 'Reports',
  clientHub: 'Client Reminders & Deadlines',
  forms: 'Forms',
  calendar: 'Calendar',
  qbImport: 'QuickBooks Import',
  payroll: 'Payroll',
  customers: 'Customers',
  vendors: 'Vendors',
  purchases: 'Purchases',
};

const REPORT_TITLES: Record<string, string> = {
  trialBalance: 'Trial Balance',
  generalLedger: 'General Ledger',
  incomeStatement: 'Income Statement',
  balanceSheet: 'Balance Sheet',
  gifiExport: 'GIFI Export',
  projections: 'Projections',
  hstSummary: 'HST Payable',
  hstReconciliation: 'HST Reconciliation',
  manualHstInput: 'Manual HST Input',
  hstQuickMethod: 'HST Quick Method',
};

export function TopBar() {
  const view = useUiStore((s) => s.view);
  const title = view.kind === 'report' ? REPORT_TITLES[view.report] : TITLES[view.kind];

  return (
    <div className="flex h-10 flex-shrink-0 items-center border-b-2 border-gold-400 bg-gradient-to-r from-brand-50 to-gold-50 px-6">
      <h1 className="text-sm font-semibold uppercase tracking-wide text-brand-900">{title}</h1>
    </div>
  );
}
