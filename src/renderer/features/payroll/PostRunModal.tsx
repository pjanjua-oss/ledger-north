import { useEffect, useState } from 'react';
import type { Account } from '@shared/domain/types';
import { Modal } from '../../components/Modal';

export function PostRunModal({
  open,
  onClose,
  onPosted,
  runId,
}: {
  open: boolean;
  onClose: () => void;
  onPosted: () => void;
  runId: number | null;
}) {
  const [bankAccounts, setBankAccounts] = useState<Account[]>([]);
  const [bankAccountId, setBankAccountId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    window.api.accounts.list({ activeOnly: true }).then((r) => {
      if (!r.ok) return;
      const banks = r.data.filter((a) => a.accountSubtype === 'Cash and Bank');
      setBankAccounts(banks);
      setBankAccountId(banks[0]?.id ?? null);
    });
  }, [open]);

  async function handlePost() {
    if (runId === null || bankAccountId === null) return;
    setBusy(true);
    setError(null);
    const result = await window.api.payrollRuns.post({ id: runId, bankAccountId });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    onPosted();
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Post Pay Run to Ledger"
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || bankAccountId === null}
            onClick={handlePost}
            className="rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            Post
          </button>
        </>
      }
    >
      <div className="space-y-3">
        {error && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        {bankAccounts.length === 0 ? (
          <p className="text-sm text-gray-500">No bank/cash accounts found. Add one in Chart of Accounts first.</p>
        ) : (
          <label className="block text-sm">
            <span className="text-gray-600">Pay net pay from</span>
            <select
              className="mt-1 w-full rounded border border-gray-300 bg-white px-2 py-1.5"
              value={bankAccountId ?? ''}
              onChange={(e) => setBankAccountId(Number(e.target.value))}
            >
              {bankAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <p className="text-xs text-gray-400">
          This posts a journal entry: Salaries, Wages &amp; Benefits (debit) against Payroll Remittances Payable and this bank account
          (credits). CPP/EI/income tax remain owing to CRA until remitted separately.
        </p>
      </div>
    </Modal>
  );
}
