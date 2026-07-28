import { useEffect, useMemo, useState } from 'react';
import type { Account, Contact, TaxCode } from '@shared/domain/types';
import { Modal } from '../../components/Modal';
import { CurrencyInput } from '../../components/CurrencyInput';
import { Combobox } from '../../components/Combobox';

const TAX_CODE_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: '—' },
  { value: 'HST', label: 'HST 13%' },
  { value: 'NonHST', label: 'No HST' },
  { value: 'Manual', label: 'Manual HST' },
];

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function BillFormModal({
  open,
  onClose,
  onSaved,
  vendors,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  vendors: Contact[];
}) {
  const [vendorId, setVendorId] = useState<number | null>(null);
  const [billDate, setBillDate] = useState(today());
  const [dueDate, setDueDate] = useState(today());
  const [categoryAccountId, setCategoryAccountId] = useState<number | null>(null);
  const [amountCents, setAmountCents] = useState(0);
  const [taxCode, setTaxCode] = useState<TaxCode | null>(null);
  const [manualHstCents, setManualHstCents] = useState(0);
  const [memo, setMemo] = useState('');
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setVendorId(vendors[0]?.id ?? null);
    setBillDate(today());
    setDueDate(today());
    setCategoryAccountId(null);
    setAmountCents(0);
    setTaxCode(null);
    setManualHstCents(0);
    setMemo('');
    window.api.accounts.list({ activeOnly: true }).then((r) => r.ok && setAccounts(r.data));
  }, [open, vendors]);

  const categoryOptions = useMemo(
    () => accounts.filter((a) => a.accountType === 'Expense' || a.accountType === 'Asset').map((a) => ({ value: String(a.id), label: a.name, sublabel: a.accountType })),
    [accounts],
  );

  async function handleSave() {
    if (vendorId === null || categoryAccountId === null) return;
    setBusy(true);
    setError(null);
    const result = await window.api.bills.create({
      vendorId,
      billDate,
      dueDate,
      categoryAccountId,
      amountCents,
      taxCode,
      manualHstCents: taxCode === 'Manual' ? manualHstCents : null,
      memo: memo || null,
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
      title="Enter Bill"
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || vendorId === null || categoryAccountId === null || amountCents <= 0}
            onClick={handleSave}
            className="rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            Save Bill
          </button>
        </>
      }
    >
      <div className="space-y-3">
        {error && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        {vendors.length === 0 ? (
          <p className="text-sm text-amber-600">Add a vendor first (Vendors page) before entering a bill.</p>
        ) : (
          <label className="block text-sm">
            <span className="text-gray-600">Vendor</span>
            <select className="mt-1 w-full rounded border border-gray-300 bg-white px-2 py-1.5" value={vendorId ?? ''} onChange={(e) => setVendorId(Number(e.target.value))}>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">
            <span className="text-gray-600">Bill Date</span>
            <input type="date" className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5" value={billDate} onChange={(e) => setBillDate(e.target.value)} />
          </label>
          <label className="block text-sm">
            <span className="text-gray-600">Due Date</span>
            <input type="date" className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>
        </div>
        <label className="block text-sm">
          <span className="text-gray-600">Category</span>
          <Combobox options={categoryOptions} value={categoryAccountId !== null ? String(categoryAccountId) : null} onChange={(v) => setCategoryAccountId(v ? Number(v) : null)} placeholder="Select an expense or asset account…" />
        </label>
        <div className="flex gap-3">
          <label className="block text-sm">
            <span className="text-gray-600">Amount</span>
            <div className="mt-1 w-40">
              <CurrencyInput valueCents={amountCents} onChange={setAmountCents} />
            </div>
          </label>
          <label className="block text-sm">
            <span className="text-gray-600">Tax</span>
            <select className="mt-1 w-36 rounded border border-gray-300 px-2 py-1.5" value={taxCode ?? ''} onChange={(e) => setTaxCode((e.target.value || null) as TaxCode | null)}>
              {TAX_CODE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          {taxCode === 'Manual' && (
            <label className="block text-sm">
              <span className="text-gray-600">HST Amount</span>
              <div className="mt-1 w-32">
                <CurrencyInput valueCents={manualHstCents} onChange={setManualHstCents} />
              </div>
            </label>
          )}
        </div>
        <label className="block text-sm">
          <span className="text-gray-600">Memo (optional)</span>
          <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5" value={memo} onChange={(e) => setMemo(e.target.value)} />
        </label>
        <p className="text-xs text-gray-400">Saving posts the bill immediately (Debit category, Credit Accounts Payable). Pay it later from the Purchases list.</p>
      </div>
    </Modal>
  );
}
