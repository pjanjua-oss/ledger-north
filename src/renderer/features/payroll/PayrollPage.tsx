import { useEffect, useState } from 'react';
import type { Employee, PayrollRun } from '@shared/domain/types';
import { CraRatesPanel } from './CraRatesPanel';
import { EmployeeFormModal } from './EmployeeFormModal';
import { PayRunFormModal } from './PayRunFormModal';
import { PostRunModal } from './PostRunModal';
import { Pd7aSummaryPanel } from './Pd7aSummaryPanel';
import { Money } from '../../components/Money';
import { useUiStore } from '../../app/store/uiStore';

export function PayrollPage() {
  const setView = useUiStore((s) => s.setView);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [showRunModal, setShowRunModal] = useState(false);
  const [postingRunId, setPostingRunId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    const [employeesResult, runsResult] = await Promise.all([window.api.employees.list(), window.api.payrollRuns.list()]);
    if (employeesResult.ok) setEmployees(employeesResult.data);
    if (runsResult.ok) setRuns(runsResult.data);
  }

  useEffect(() => {
    refresh();
  }, []);

  const employeeNameById = new Map(employees.map((e) => [e.id, e.name]));
  const activeEmployees = employees.filter((e) => e.isActive);

  async function handleDeleteRun(id: number) {
    setError(null);
    const result = await window.api.payrollRuns.delete(id);
    if (!result.ok) return setError(result.error);
    refresh();
  }

  async function handleDeactivate(id: number) {
    await window.api.employees.deactivate(id);
    refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-brand-900">Payroll</h1>
        <p className="mt-1 text-sm text-gray-500">Run pay for your employees — CPP and EI are calculated automatically; income tax is entered from the CRA's PDOC.</p>
      </div>

      <CraRatesPanel />

      {error && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

      <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-900">Employees</h2>
          <button
            type="button"
            onClick={() => {
              setEditingEmployee(null);
              setShowEmployeeModal(true);
            }}
            className="rounded bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
          >
            + Add Employee
          </button>
        </div>
        {employees.length === 0 ? (
          <p className="text-sm text-gray-400">No employees yet. Add one to run their first pay period.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-400">
                <th className="pb-2">Name</th>
                <th className="pb-2">Province</th>
                <th className="pb-2">Pay Type</th>
                <th className="pb-2">Rate</th>
                <th className="pb-2">Status</th>
                <th className="pb-2" />
              </tr>
            </thead>
            <tbody>
              {employees.map((e) => (
                <tr key={e.id} className="border-b border-gray-100">
                  <td className="py-2 font-medium text-gray-800">{e.name}</td>
                  <td className="py-2 text-gray-600">{e.province}</td>
                  <td className="py-2 text-gray-600">{e.payType}</td>
                  <td className="py-2 text-gray-600">
                    {e.payType === 'Hourly' ? <>{e.hourlyRateCents !== null && <Money cents={e.hourlyRateCents} />}/hr</> : e.annualSalaryCents !== null && <Money cents={e.annualSalaryCents} />}
                  </td>
                  <td className="py-2">
                    <span className={`rounded px-1.5 py-0.5 text-xs ${e.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-500'}`}>
                      {e.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-2 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEmployee(e);
                        setShowEmployeeModal(true);
                      }}
                      className="mr-2 text-xs font-medium text-brand-600 hover:underline"
                    >
                      Edit
                    </button>
                    {e.isActive && (
                      <button type="button" onClick={() => handleDeactivate(e.id)} className="text-xs font-medium text-gray-400 hover:underline">
                        Deactivate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-900">Pay Runs</h2>
          <button
            type="button"
            disabled={activeEmployees.length === 0}
            onClick={() => setShowRunModal(true)}
            className="rounded bg-gold-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-gold-600 disabled:opacity-50"
          >
            + Run Payroll
          </button>
        </div>
        {runs.length === 0 ? (
          <p className="text-sm text-gray-400">No pay runs yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-400">
                <th className="pb-2">Employee</th>
                <th className="pb-2">Period</th>
                <th className="pb-2">Pay Date</th>
                <th className="pb-2 text-right">Gross</th>
                <th className="pb-2 text-right">Net Pay</th>
                <th className="pb-2">Status</th>
                <th className="pb-2" />
              </tr>
            </thead>
            <tbody>
              {runs.map((r) => (
                <tr key={r.id} className="border-b border-gray-100">
                  <td className="py-2 font-medium text-gray-800">{employeeNameById.get(r.employeeId) ?? '—'}</td>
                  <td className="py-2 text-gray-600">
                    {r.payPeriodStart} – {r.payPeriodEnd}
                  </td>
                  <td className="py-2 text-gray-600">{r.payDate}</td>
                  <td className="py-2 text-right">
                    <Money cents={r.grossPayCents + r.vacationPayCents} />
                  </td>
                  <td className="py-2 text-right font-medium">
                    <Money cents={r.netPayCents} />
                  </td>
                  <td className="py-2">
                    <span className={`rounded px-1.5 py-0.5 text-xs ${r.status === 'posted' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>{r.status}</span>
                  </td>
                  <td className="py-2 text-right">
                    {r.status === 'draft' ? (
                      <>
                        <button type="button" onClick={() => setPostingRunId(r.id)} className="mr-2 text-xs font-medium text-brand-600 hover:underline">
                          Post
                        </button>
                        <button type="button" onClick={() => handleDeleteRun(r.id)} className="text-xs font-medium text-red-500 hover:underline">
                          Delete
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setView({ kind: 'paystub', runId: r.id })}
                          className="mr-2 text-xs font-medium text-brand-600 hover:underline"
                        >
                          Print Paystub
                        </button>
                        <span className="text-xs text-gray-400">Journal #{r.journalEntryId}</span>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <Pd7aSummaryPanel runs={runs} />

      <EmployeeFormModal open={showEmployeeModal} onClose={() => setShowEmployeeModal(false)} onSaved={refresh} editing={editingEmployee} />
      <PayRunFormModal open={showRunModal} onClose={() => setShowRunModal(false)} onSaved={refresh} employees={activeEmployees} />
      <PostRunModal open={postingRunId !== null} onClose={() => setPostingRunId(null)} onPosted={refresh} runId={postingRunId} />
    </div>
  );
}
