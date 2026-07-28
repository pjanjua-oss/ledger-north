import { useEffect, useState } from 'react';
import { Money } from '../../components/Money';
import { useUiStore } from '../../app/store/uiStore';

type PaystubResult = Extract<Awaited<ReturnType<typeof window.api.payrollRuns.getPaystub>>, { ok: true }>['data'];

function Row({ label, current, ytd, bold = false }: { label: string; current: number; ytd?: number; bold?: boolean }) {
  return (
    <tr className={bold ? 'font-semibold' : ''}>
      <td className="py-1 pr-4 text-gray-700">{label}</td>
      <td className="py-1 pr-4 text-right">
        <Money cents={current} />
      </td>
      <td className="py-1 text-right text-gray-500">{ytd !== undefined ? <Money cents={ytd} /> : ''}</td>
    </tr>
  );
}

export function PaystubPage({ runId }: { runId: number }) {
  const setView = useUiStore((s) => s.setView);
  const [data, setData] = useState<PaystubResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    window.api.payrollRuns.getPaystub(runId).then((r) => {
      if (!r.ok) return setError(r.error);
      setData(r.data);
    });
  }, [runId]);

  if (error) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-gray-50">
        <div className="rounded bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-400">Loading…</p>
      </div>
    );
  }

  const { run, employee, company, ytdThroughThisRun } = data;
  const cppEmployee = run.cpp1EmployeeCents + run.cpp2EmployeeCents;
  const cppEmployer = run.cpp1EmployerCents + run.cpp2EmployerCents;
  const totalDeductions = cppEmployee + run.eiEmployeeCents + run.incomeTaxCents;
  const grossPay = run.grossPayCents + run.vacationPayCents;

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="mx-auto mb-4 flex max-w-2xl items-center gap-3 print:hidden">
        <button type="button" onClick={() => setView({ kind: 'payroll' })} className="text-sm text-brand-600 hover:underline">
          ← Back to Payroll
        </button>
        <button type="button" onClick={() => window.print()} className="ml-auto rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
          Print
        </button>
      </div>

      <div className="mx-auto max-w-2xl rounded-lg border border-gray-200 bg-white p-8 shadow-sm print:border-0 print:shadow-none">
        <div className="flex items-start justify-between border-b border-gray-300 pb-4">
          <div>
            <h1 className="text-lg font-bold text-gray-900">{company.legalName}</h1>
            {company.businessNumber && <p className="text-xs text-gray-500">BN: {company.businessNumber}</p>}
          </div>
          <div className="text-right">
            <h2 className="text-base font-semibold text-gray-900">Pay Statement</h2>
            <p className="text-xs text-gray-500">Pay Date: {run.payDate}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-xs uppercase tracking-wide text-gray-400">Employee</div>
            <div className="font-medium text-gray-900">{employee.name}</div>
            <div className="text-gray-500">{employee.province}</div>
            {employee.sinLastFour && <div className="text-gray-500">SIN: ***-***-{employee.sinLastFour}</div>}
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-wide text-gray-400">Pay Period</div>
            <div className="text-gray-900">
              {run.payPeriodStart} to {run.payPeriodEnd}
            </div>
            {employee.payType === 'Hourly' && (
              <div className="text-gray-500">
                {run.regularHours ?? 0} reg hrs{run.overtimeHours ? ` + ${run.overtimeHours} OT hrs` : ''}
              </div>
            )}
          </div>
        </div>

        <table className="mt-6 w-full text-sm">
          <thead>
            <tr className="border-b border-gray-300 text-xs uppercase tracking-wide text-gray-400">
              <th className="pb-1 text-left">Earnings &amp; Deductions</th>
              <th className="pb-1 text-right">Current</th>
              <th className="pb-1 text-right">Year to Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            <Row label="Regular / Vacation Pay" current={grossPay} />
            <Row label="Gross Pay" current={grossPay} ytd={ytdThroughThisRun.grossPayCents} bold />
          </tbody>
          <tbody className="divide-y divide-gray-100 border-t border-gray-300">
            <Row label="CPP" current={-cppEmployee} ytd={-ytdThroughThisRun.cppEmployeeCents} />
            <Row label="EI" current={-run.eiEmployeeCents} ytd={-ytdThroughThisRun.eiEmployeeCents} />
            <Row label="Income Tax" current={-run.incomeTaxCents} ytd={-ytdThroughThisRun.incomeTaxCents} />
            <Row label="Total Deductions" current={-totalDeductions} bold />
          </tbody>
          <tbody className="border-t-2 border-gray-800">
            <Row label="Net Pay" current={run.netPayCents} ytd={ytdThroughThisRun.netPayCents} bold />
          </tbody>
        </table>

        <div className="mt-6 rounded bg-gray-50 p-3 text-xs text-gray-500">
          <div className="mb-1 font-semibold uppercase tracking-wide text-gray-400">Employer Contributions (not deducted from pay)</div>
          <div className="flex justify-between">
            <span>Employer CPP</span>
            <Money cents={cppEmployer} />
          </div>
          <div className="flex justify-between">
            <span>Employer EI</span>
            <Money cents={run.eiEmployerCents} />
          </div>
        </div>

        <p className="mt-6 text-center text-[10px] text-gray-400">
          This pay statement is generated from figures entered in the software, including income tax as entered from the CRA's Payroll
          Deductions Online Calculator. Retain for your records.
        </p>
      </div>
    </div>
  );
}
