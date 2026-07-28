import { useEffect, useState } from 'react';
import { useUiStore, type ReportKind } from './app/store/uiStore';
import { AppShell } from './layout/AppShell';
import { WelcomePage } from './features/welcome/WelcomePage';
import { LicenseGatePage } from './features/licensing/LicenseGatePage';
import { NewCompanyModal } from './features/company/NewCompanyModal';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { CompanySettingsPage } from './features/company-settings/CompanySettingsPage';
import { ChartOfAccountsPage } from './features/chart-of-accounts/ChartOfAccountsPage';
import { JournalEntryListPage } from './features/journal-entries/JournalEntryListPage';
import { JournalEntryFormPage } from './features/journal-entries/JournalEntryFormPage';
import { QuickEntryPage } from './features/quick-entry/QuickEntryPage';
import { BankImportPage } from './features/bank-import/BankImportPage';
import { TrialBalancePage } from './features/reports/TrialBalancePage';
import { GeneralLedgerPage } from './features/reports/GeneralLedgerPage';
import { IncomeStatementPage } from './features/reports/IncomeStatementPage';
import { BalanceSheetPage } from './features/reports/BalanceSheetPage';
import { GifiExportPage } from './features/reports/GifiExportPage';
import { ProjectionsPage } from './features/reports/ProjectionsPage';
import { HstSummaryPage } from './features/reports/HstSummaryPage';
import { HstReconciliationPage } from './features/reports/HstReconciliationPage';
import { ManualHstInputPage } from './features/reports/ManualHstInputPage';
import { ReportsHubPage } from './features/reports/ReportsHubPage';
import { HstCentrePage } from './features/hst-centre/HstCentrePage';
import { HstQuickMethodPage } from './features/reports/HstQuickMethodPage';
import { ClientHubPage } from './features/client-hub/ClientHubPage';
import { PayrollPage } from './features/payroll/PayrollPage';
import { ContactsPage } from './features/contacts/ContactsPage';
import { PurchasesPage } from './features/purchases/PurchasesPage';
import { PaystubPage } from './features/payroll/PaystubPage';
import { FormsPage } from './features/forms/FormsPage';
import { CalendarPage } from './features/calendar/CalendarPage';
import { QuickBooksImportPage } from './features/qb-import/QuickBooksImportPage';

function ReportView({ report }: { report: ReportKind }) {
  switch (report) {
    case 'trialBalance':
      return <TrialBalancePage />;
    case 'generalLedger':
      return <GeneralLedgerPage />;
    case 'incomeStatement':
      return <IncomeStatementPage />;
    case 'balanceSheet':
      return <BalanceSheetPage />;
    case 'gifiExport':
      return <GifiExportPage />;
    case 'projections':
      return <ProjectionsPage />;
    case 'hstSummary':
      return <HstSummaryPage />;
    case 'hstReconciliation':
      return <HstReconciliationPage />;
    case 'manualHstInput':
      return <ManualHstInputPage />;
    case 'hstQuickMethod':
      return <HstQuickMethodPage />;
  }
}

export default function App() {
  const view = useUiStore((s) => s.view);
  const setCompany = useUiStore((s) => s.setCompany);
  const showNewCompanyModal = useUiStore((s) => s.showNewCompanyModal);
  const setShowNewCompanyModal = useUiStore((s) => s.setShowNewCompanyModal);
  const [licenseChecked, setLicenseChecked] = useState(false);
  const [licensed, setLicensed] = useState(false);
  const [licenseError, setLicenseError] = useState<string | undefined>(undefined);

  useEffect(() => {
    window.api.license.status().then((r) => {
      setLicensed(r.ok && r.data.licensed);
      setLicenseError(r.ok ? r.data.error : r.error);
      setLicenseChecked(true);
    });
  }, []);

  useEffect(() => {
    const unsubscribeChanged = window.api.events.onCompanyChanged((event) => {
      setCompany(event.opened ? event.filePath : null, event.opened ? event.company.legalName : null);
    });
    const unsubscribeTrigger = window.api.events.onTriggerNewCompany(() => setShowNewCompanyModal(true));
    return () => {
      unsubscribeChanged();
      unsubscribeTrigger();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!licenseChecked) return <div className="flex h-screen w-screen items-center justify-center bg-brand-900" />;
  if (!licensed) return <LicenseGatePage initialError={licenseError} onActivated={() => setLicensed(true)} />;

  return (
    <>
      {view.kind === 'welcome' ? (
        <WelcomePage />
      ) : view.kind === 'paystub' ? (
        <PaystubPage runId={view.runId} />
      ) : (
        <AppShell>
          {view.kind === 'dashboard' && <DashboardPage />}
          {view.kind === 'chartOfAccounts' && <ChartOfAccountsPage />}
          {view.kind === 'journalList' && <JournalEntryListPage />}
          {view.kind === 'journalForm' && <JournalEntryFormPage id={view.id} />}
          {view.kind === 'quickEntry' && <QuickEntryPage type={view.type} />}
          {view.kind === 'bankImport' && <BankImportPage />}
          {view.kind === 'companySettings' && <CompanySettingsPage />}
          {view.kind === 'report' && <ReportView report={view.report} />}
          {view.kind === 'hstCentre' && <HstCentrePage />}
          {view.kind === 'reportsHub' && <ReportsHubPage />}
          {view.kind === 'clientHub' && <ClientHubPage />}
          {view.kind === 'payroll' && <PayrollPage />}
          {view.kind === 'customers' && <ContactsPage kind="customer" />}
          {view.kind === 'vendors' && <ContactsPage kind="vendor" />}
          {view.kind === 'purchases' && <PurchasesPage />}
          {view.kind === 'forms' && <FormsPage />}
          {view.kind === 'calendar' && <CalendarPage />}
          {view.kind === 'qbImport' && <QuickBooksImportPage />}
        </AppShell>
      )}
      <NewCompanyModal open={showNewCompanyModal} onClose={() => setShowNewCompanyModal(false)} />
    </>
  );
}
