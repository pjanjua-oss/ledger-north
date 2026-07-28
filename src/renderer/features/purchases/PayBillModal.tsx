import { useEffect, useState } from 'react';
import type { Account } from '@shared/domain/types';
import { Modal } from '../../components/Modal';

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function PayBillModal({
  open,
  onClose,
  onPaid,
  billId,
}: {
  open: boolean;
  onClose: () => void;
  onPaid: () => void;
  billId: number | null;
}) {
  const [bankAccounts, setBankAccounts] = useState<Account[]>([]);
  const [bankAccountId, setBankAccountId] = useState<number | null>(null);
  const [paymentDate, setPaymentDate] = useState(today());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setPaymentDate(today());
    window.api.accounts.list({ activeOnly: true }).then((r) => {
      if (!r.ok) return;
      const banks = r.data.filter((a) => a.accountSubtype === 'Cash and Bank');
      setBankAccounts(banks);
      setBankAccountId(banks[0]?.id ?? null);
    });
  }, [open]);

  async function handlePay() {
    if (billId === null || bankAccountId === null) return;
    setBusy(true);
    setError(null);
    const result = await window.api.bills.pay({ id: billId, bankAccountId, paymentDate });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    onPaid();
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Pay Bill"
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || bankAccountId === null}
            onClick={handlePay}
            className="rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            Pay
          </button>
        </>
      }
    >
      <div className="space-y-3">
        {error && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        <label className="block text-sm">
          <span className="text-gray-600">Payment Date</span>
          <input type="date" className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} />
        </label>
        {bankAccounts.length === 0 ? (
          <p className="text-sm text-gray-500">No bank/cash accounts found. Add one in Chart of Accounts first.</p>
        ) : (
          <label className="block text-sm">
            <span className="text-gray-600">Pay from</span>
            <select className="mt-1 w-full rounded border border-gray-300 bg-white px-2 py-1.5" value={bankAccountId ?? ''} onChange={(e) => setBankAccountId(Number(e.target.value))}>
              {bankAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
    </Modal>
  );
}
