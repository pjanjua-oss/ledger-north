import { useEffect, useState } from 'react';
import { useUiStore } from '../../app/store/uiStore';
import { HubCard } from '../../components/HubCard';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function HstCentrePage() {
  const setView = useUiStore((s) => s.setView);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    window.api.reports.hstSummary({ periodStart: '2000-01-01', periodEnd: todayIso() }).then((r) => {
      if (r.ok) setPendingCount(r.data.manualReviewLines.filter((l) => l.manualHstCents === null).length);
    });
  }, []);

  return (
    <div className="max-w-3xl">
      <p className="mb-4 text-sm text-gray-500">Everything related to GST/HST tracking, remittance estimates, and mixed-supply purchases.</p>
      <div className="grid grid-cols-2 gap-4">
        <HubCard
          title="HST Payable"
          description="Monthly, quarterly, and annual collected vs. ITC, plus a by-account breakdown."
          onClick={() => setView({ kind: 'report', report: 'hstSummary' })}
        />
        <HubCard
          title="HST Reconciliation"
          description="Double-check HST figures against your Sales/Purchases/Expenses totals for the period."
          onClick={() => setView({ kind: 'report', report: 'hstReconciliation' })}
        />
        <HubCard
          title="Manual HST Input"
          description="Enter and link the real HST for wholesale/cash-and-carry invoices that can't use the flat 13% rule."
          onClick={() => setView({ kind: 'report', report: 'manualHstInput' })}
          badge={pendingCount > 0 ? <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">{pendingCount} pending</span> : undefined}
        />
        <HubCard
          title="HST Quick Method"
          description="Estimate CRA Quick Method remittance — a flat rate on tax-included sales instead of tracking input tax credits."
          onClick={() => setView({ kind: 'report', report: 'hstQuickMethod' })}
        />
      </div>
    </div>
  );
}
