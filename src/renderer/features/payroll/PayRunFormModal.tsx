import { useEffect, useState } from 'react';
import type { Employee } from '@shared/domain/types';
import type { PayCalculationResult } from '@shared/domain/payroll/calculatePay';
import { Modal } from '../../components/Modal';
import { CurrencyInput } from '../../components/CurrencyInput';
import { Money } from '../../components/Money';

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function PayRunFormModal({
  open,
  onClose,
  onSaved,
  employees,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  employees: Employee[];
}) {
  const [employeeId, setEmployeeId] = useState<number | null>(null);
  const [payPeriodStart, setPayPeriodStart] = useState(today());
  const [payPeriodEnd, setPayPeriodEnd] = useState(today());
  const [payDate, setPayDate] = useState(today());
  const [regularHours, setRegularHours] = useState('');
  const [overtimeHours, setOvertimeHours] = useState('');
  const [incomeTaxCents, setIncomeTaxCents] = useState(0);
  const [preview, setPreview] = useState<PayCalculationResult | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const employee = employees.find((e) => e.id === employeeId) ?? null;

  useEffect(() => {
    if (!open) return;
    setError(null);
    setEmployeeId(employees[0]?.id ?? null);
    setPayPeriodStart(today());
    setPayPeriodEnd(today());
    setPayDate(today());
    setRegularHours('');
    setOvertimeHours('');
    setIncomeTaxCents(0);
    setPreview(null);
  }, [open, employees]);

  useEffect(() => {
    if (!open || employeeId === null) return;
    let cancelled = false;
    setPreviewError(null);
    window.api.payrollRuns
      .calculate({
        employeeId,
        payPeriodStart,
        payPeriodEnd,
        payDate,
        regularHours: regularHours ? Number(regularHours) : null,
        overtimeHours: overtimeHours ? Number(overtimeHours) : null,
        incomeTaxCents,
      })
      .then((result) => {
        if (cancelled) return;
        if (!result.ok) return setPreviewError(result.error);
        setPreview(result.data);
      });
    return () => {
      cancelled = true;
    };
  }, [open, employeeId, payPeriodStart, payPeriodEnd, payDate, regularHours, overtimeHours, incomeTaxCents]);

  async function handleSave() {
    if (employeeId === null) return;
    setBusy(true);
    setError(null);
    const result = await window.api.payrollRuns.create({
      employeeId,
      payPeriodStart,
      payPeriodEnd,
      payDate,
      regularHours: regularHours ? Number(regularHours) : null,
      overtimeHours: overtimeHours ? Number(overtimeHours) : null,
      incomeTaxCents,
    });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    onSaved();
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Run Payroll"
      wide
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || employeeId === null || !preview || preview.netPayCents < 0}
            onClick={handleSave}
            className="rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            Save Draft
          </button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-6">
        <div className="space-y-3">
          {error && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <label className="block text-sm">
            <span className="text-gray-600">Employee</span>
            <select
              className="mt-1 w-full rounded border border-gray-300 bg-white px-2 py-1.5"
              value={employeeId ?? ''}
              onChange={(e) => setEmployeeId(e.target.value ? Number(e.target.value) : null)}
            >
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-3 gap-2">
            <label className="block text-sm">
              <span className="text-gray-600">Period Start</span>
              <input type="date" className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5" value={payPeriodStart} onChange={(e) => setPayPeriodStart(e.target.value)} />
            </label>
            <label className="block text-sm">
              <span className="text-gray-600">Period End</span>
              <input type="date" className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5" value={payPeriodEnd} onChange={(e) => setPayPeriodEnd(e.target.value)} />
            </label>
            <label className="block text-sm">
              <span className="text-gray-600">Pay Date</span>
              <input type="date" className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5" value={payDate} onChange={(e) => setPayDate(e.target.value)} />
            </label>
          </div>
          {employee?.payType === 'Hourly' ? (
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-sm">
                <span className="text-gray-600">Regular Hours</span>
                <input type="number" min={0} step="0.25" className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5" value={regularHours} onChange={(e) => setRegularHours(e.target.value)} />
              </label>
              <label className="block text-sm">
                <span className="text-gray-600">Overtime Hours</span>
                <input type="number" min={0} step="0.25" className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5" value={overtimeHours} onChange={(e) => setOvertimeHours(e.target.value)} />
              </label>
            </div>
          ) : (
            <p className="text-xs text-gray-400">Salaried employee — gross pay is annual salary ÷ pay periods per year.</p>
          )}
          <label className="block text-sm">
            <span className="text-gray-600">Income Tax (from CRA PDOC)</span>
            <CurrencyInput valueCents={incomeTaxCents} onChange={setIncomeTaxCents} />
            <p className="mt-1 text-xs text-gray-400">
              Enter the exact figure from the CRA's Payroll Deductions Online Calculator — CPP and EI below are computed for you.
            </p>
          </label>
        </div>

        <div className="rounded border border-gray-200 bg-gray-50 p-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Calculated Pay</h3>
          {previewError && <p className="text-sm text-red-600">{previewError}</p>}
          {preview && (
            <dl className="space-y-1 text-sm">
              <Row label="Regular Pay" cents={preview.regularPayCents} />
              <Row label="Overtime Pay" cents={preview.overtimePayCents} />
              <Row label="Vacation Pay" cents={preview.vacationPayCents} />
              <Row label="Gross Pay" cents={preview.grossPayCents + preview.vacationPayCents} bold />
              <div className="my-2 border-t border-gray-200" />
              <Row label="CPP" cents={-(preview.cpp1EmployeeCents + preview.cpp2EmployeeCents)} />
              <Row label="EI" cents={-preview.eiEmployeeCents} />
              <Row label="Income Tax" cents={-preview.incomeTaxCents} />
              <div className="my-2 border-t border-gray-200" />
              <Row label="Net Pay" cents={preview.netPayCents} bold />
              <div className="my-2 border-t border-gray-200" />
              <Row label="Employer CPP" cents={preview.cpp1EmployerCents + preview.cpp2EmployerCents} muted />
              <Row label="Employer EI" cents={preview.eiEmployerCents} muted />
              <Row label="Total Employer Cost" cents={preview.totalEmployerCostCents} muted bold />
            </dl>
          )}
          {preview && preview.netPayCents < 0 && (
            <p className="mt-2 text-xs font-medium text-red-600">Net pay is negative — the income tax entered exceeds gross pay minus CPP/EI. Check the PDOC figure.</p>
          )}
        </div>
      </div>
    </Modal>
  );
}

function Row({ label, cents, bold = false, muted = false }: { label: string; cents: number; bold?: boolean; muted?: boolean }) {
  return (
    <div className={`flex items-center justify-between ${bold ? 'font-semibold' : ''} ${muted ? 'text-gray-400' : 'text-gray-700'}`}>
      <span>{label}</span>
      <Money cents={cents} />
    </div>
  );
}
