import { useEffect, useState } from 'react';
import type { Employee, PayType } from '@shared/domain/types';
import { Modal } from '../../components/Modal';
import { CurrencyInput } from '../../components/CurrencyInput';

const PROVINCES = ['ON', 'BC', 'AB', 'SK', 'MB', 'QC', 'NB', 'NS', 'PE', 'NL', 'YT', 'NT', 'NU'];

export function EmployeeFormModal({
  open,
  onClose,
  onSaved,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  editing: Employee | null;
}) {
  const [name, setName] = useState('');
  const [province, setProvince] = useState('ON');
  const [payType, setPayType] = useState<PayType>('Hourly');
  const [hourlyRateCents, setHourlyRateCents] = useState(0);
  const [annualSalaryCents, setAnnualSalaryCents] = useState(0);
  const [payPeriodsPerYear, setPayPeriodsPerYear] = useState(26);
  const [vacationPayRate, setVacationPayRate] = useState(4);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setName(editing?.name ?? '');
    setProvince(editing?.province ?? 'ON');
    setPayType(editing?.payType ?? 'Hourly');
    setHourlyRateCents(editing?.hourlyRateCents ?? 0);
    setAnnualSalaryCents(editing?.annualSalaryCents ?? 0);
    setPayPeriodsPerYear(editing?.payPeriodsPerYear ?? 26);
    setVacationPayRate((editing?.vacationPayRate ?? 0.04) * 100);
  }, [open, editing]);

  async function handleSave() {
    setBusy(true);
    setError(null);
    const payload = {
      name,
      province,
      payType,
      hourlyRateCents: payType === 'Hourly' ? hourlyRateCents : null,
      annualSalaryCents: payType === 'Salary' ? annualSalaryCents : null,
      payPeriodsPerYear,
      vacationPayRate: vacationPayRate / 100,
    };
    const result = editing ? await window.api.employees.update({ id: editing.id, patch: payload }) : await window.api.employees.create(payload);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    onSaved();
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit Employee' : 'Add Employee'}
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || !name.trim()}
            onClick={handleSave}
            className="rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            Save
          </button>
        </>
      }
    >
      <div className="space-y-3">
        {error && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        <label className="block text-sm">
          <span className="text-gray-600">Employee Name</span>
          <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">
            <span className="text-gray-600">Province</span>
            <select className="mt-1 w-full rounded border border-gray-300 bg-white px-2 py-1.5" value={province} onChange={(e) => setProvince(e.target.value)}>
              {PROVINCES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-gray-600">Pay Type</span>
            <select className="mt-1 w-full rounded border border-gray-300 bg-white px-2 py-1.5" value={payType} onChange={(e) => setPayType(e.target.value as PayType)}>
              <option value="Hourly">Hourly</option>
              <option value="Salary">Salary</option>
            </select>
          </label>
        </div>
        {payType === 'Hourly' ? (
          <label className="block text-sm">
            <span className="text-gray-600">Hourly Rate</span>
            <CurrencyInput valueCents={hourlyRateCents} onChange={setHourlyRateCents} />
          </label>
        ) : (
          <label className="block text-sm">
            <span className="text-gray-600">Annual Salary</span>
            <CurrencyInput valueCents={annualSalaryCents} onChange={setAnnualSalaryCents} />
          </label>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">
            <span className="text-gray-600">Pay Periods / Year</span>
            <select
              className="mt-1 w-full rounded border border-gray-300 bg-white px-2 py-1.5"
              value={payPeriodsPerYear}
              onChange={(e) => setPayPeriodsPerYear(Number(e.target.value))}
            >
              <option value={52}>Weekly (52)</option>
              <option value={26}>Biweekly (26)</option>
              <option value={24}>Semi-monthly (24)</option>
              <option value={12}>Monthly (12)</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-gray-600">Vacation Pay %</span>
            <input
              type="number"
              step="0.1"
              min={0}
              max={100}
              className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5"
              value={vacationPayRate}
              onChange={(e) => setVacationPayRate(Number(e.target.value))}
            />
          </label>
        </div>
      </div>
    </Modal>
  );
}
