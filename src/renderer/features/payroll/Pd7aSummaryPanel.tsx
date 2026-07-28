import { useMemo, useState } from 'react';
import type { PayrollRun } from '@shared/domain/types';
import { computePd7aMonthlyBreakdown, computePd7aSummary } from '@shared/domain/payroll/computePd7aSummary';
import { Money } from '../../components/Money';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
function monthStartIso(): string {
  return `${todayIso().slice(0, 7)}-01`;
}

export function Pd7aSummaryPanel({ runs }: { runs: PayrollRun[] }) {
  const [payDateFrom, setPayDateFrom] = useState(monthStartIso());
  const [payDateTo, setPayDateTo] = useState(todayIso());

  const summary = useMemo(() => computePd7aSummary(runs, payDateFrom, payDateTo), [runs, payDateFrom, payDateTo]);
  const monthly = useMemo(() => computePd7aMonthlyBreakdown(runs), [runs]);

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-900">PD7A Remittance Summary</h2>
        <span className="rounded bg-red-50 px-2 py-1 text-xs font-medium text-red-700">Confirm exact amount &amp; due date on your CRA PD7A / My Business Account</span>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-3">
        <label className="text-sm">
          <span className="text-gray-600">Pay Date From</span>
          <input type="date" className="ml-2 rounded border border-gray-300 px-2 py-1.5 text-sm" value={payDateFrom} onChange={(e) => setPayDateFrom(e.target.value)} />
        </label>
        <label className="text-sm">
          <span className="text-gray-600">To</span>
          <input type="date" className="ml-2 rounded border border-gray-300 px-2 py-1.5 text-sm" value={payDateTo} onChange={(e) => setPayDateTo(e.target.value)} />
        </label>
      </div>

      {summary.payRunCount === 0 ? (
        <p className="text-sm text-gray-400">No posted pay runs with a pay date in this range.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label="Gross Payroll" cents={summary.grossPayrollCents} />
          <Stat label="CPP (employee + employer)" cents={summary.cppEmployeeCents + summary.cppEmployerCents} />
          <Stat label="EI (employee + employer)" cents={summary.eiEmployeeCents + summary.eiEmployerCents} />
          <Stat label="Income Tax Withheld" cents={summary.incomeTaxCents} />
          <div className="col-span-2 rounded border border-brand-200 bg-brand-50 p-3 sm:col-span-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-brand-900">Total Remittance Due</span>
              <span className="text-lg font-bold text-brand-900">
                <Money cents={summary.totalRemittanceCents} />
              </span>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              {summary.payRunCount} pay run{summary.payRunCount === 1 ? '' : 's'}, {summary.employeeCount} employee{summary.employeeCount === 1 ? '' : 's'}
            </p>
          </div>
        </div>
      )}

      {monthly.length > 0 && (
        <div className="mt-4">
          <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">Monthly Breakdown</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-400">
                <th className="pb-1.5">Month</th>
                <th className="pb-1.5 text-right">Gross</th>
                <th className="pb-1.5 text-right">CPP</th>
                <th className="pb-1.5 text-right">EI</th>
                <th className="pb-1.5 text-right">Income Tax</th>
                <th className="pb-1.5 text-right">Total Remittance</th>
              </tr>
            </thead>
            <tbody>
              {monthly.map((m) => (
                <tr key={m.payDateFrom} className="border-b border-gray-100">
                  <td className="py-1.5 text-gray-700">{m.payDateFrom.slice(0, 7)}</td>
                  <td className="py-1.5 text-right">
                    <Money cents={m.grossPayrollCents} />
                  </td>
                  <td className="py-1.5 text-right">
                    <Money cents={m.cppEmployeeCents + m.cppEmployerCents} />
                  </td>
                  <td className="py-1.5 text-right">
                    <Money cents={m.eiEmployeeCents + m.eiEmployerCents} />
                  </td>
                  <td className="py-1.5 text-right">
                    <Money cents={m.incomeTaxCents} />
                  </td>
                  <td className="py-1.5 text-right font-medium">
                    <Money cents={m.totalRemittanceCents} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-3 text-xs text-gray-400">
        Computed from your posted pay runs, grouped by pay date. CRA's actual PD7A statement may include prior balances, penalties, or
        interest not reflected here, and your remittance due date depends on your assigned remitter type (regular, quarterly, or
        accelerated) — verify both in your CRA My Business Account before sending payment.
      </p>
    </section>
  );
}

function Stat({ label, cents }: { label: string; cents: number }) {
  return (
    <div>
      <div className="text-xs text-gray-500">{label}</div>
      <div className="text-base font-semibold text-gray-900">
        <Money cents={cents} />
      </div>
    </div>
  );
}
