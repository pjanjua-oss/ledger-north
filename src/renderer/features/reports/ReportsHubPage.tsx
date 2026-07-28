import { useUiStore } from '../../app/store/uiStore';
import { HubCard } from '../../components/HubCard';

export function ReportsHubPage() {
  const setView = useUiStore((s) => s.setView);

  return (
    <div className="max-w-3xl">
      <p className="mb-4 text-sm text-gray-500">Core financial statements and analysis.</p>
      <div className="grid grid-cols-2 gap-4">
        <HubCard title="Trial Balance" description="Every account balance, debits and credits in agreement." onClick={() => setView({ kind: 'report', report: 'trialBalance' })} />
        <HubCard title="General Ledger" description="Full transaction history and running balance for one account." onClick={() => setView({ kind: 'report', report: 'generalLedger' })} />
        <HubCard title="Income Statement" description="Revenue, expenses, and net income for a period." onClick={() => setView({ kind: 'report', report: 'incomeStatement' })} />
        <HubCard title="Balance Sheet" description="Assets, liabilities, and equity as of a date." onClick={() => setView({ kind: 'report', report: 'balanceSheet' })} />
        <HubCard title="GIFI Export" description="Chart of accounts mapped to CRA GIFI codes for T2 filing." onClick={() => setView({ kind: 'report', report: 'gifiExport' })} />
        <HubCard title="Projections" description="Trailing average revenue/expense trend with a simple forward estimate." onClick={() => setView({ kind: 'report', report: 'projections' })} />
      </div>
    </div>
  );
}
