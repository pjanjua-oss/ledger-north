import { useEffect, useState } from 'react';
import type { Bill, Contact } from '@shared/domain/types';
import { BillFormModal } from './BillFormModal';
import { PayBillModal } from './PayBillModal';
import { Money } from '../../components/Money';

export function PurchasesPage() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [vendors, setVendors] = useState<Contact[]>([]);
  const [showBillModal, setShowBillModal] = useState(false);
  const [payingBillId, setPayingBillId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    const [billsResult, vendorsResult] = await Promise.all([window.api.bills.list(), window.api.vendors.list()]);
    if (billsResult.ok) setBills(billsResult.data);
    if (vendorsResult.ok) setVendors(vendorsResult.data.filter((v) => v.isActive));
  }

  useEffect(() => {
    refresh();
  }, []);

  const vendorNameById = new Map(vendors.map((v) => [v.id, v.name]));

  async function handleDelete(id: number) {
    setError(null);
    const result = await window.api.bills.delete(id);
    if (!result.ok) return setError(result.error);
    refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-brand-900">Purchases</h1>
          <p className="mt-1 text-sm text-gray-500">Enter vendor bills and mark them paid when settled.</p>
        </div>
        <button
          type="button"
          disabled={vendors.length === 0}
          onClick={() => setShowBillModal(true)}
          className="rounded bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          + Enter Bill
        </button>
      </div>

      {error && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      {vendors.length === 0 && <p className="text-sm text-amber-600">Add a vendor first (Vendors page) before entering a bill.</p>}

      <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        {bills.length === 0 ? (
          <p className="text-sm text-gray-400">No bills yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-400">
                <th className="pb-2">Vendor</th>
                <th className="pb-2">Bill Date</th>
                <th className="pb-2">Due Date</th>
                <th className="pb-2 text-right">Amount</th>
                <th className="pb-2">Status</th>
                <th className="pb-2" />
              </tr>
            </thead>
            <tbody>
              {bills.map((b) => (
                <tr key={b.id} className="border-b border-gray-100">
                  <td className="py-2 font-medium text-gray-800">{vendorNameById.get(b.vendorId) ?? '—'}</td>
                  <td className="py-2 text-gray-600">{b.billDate}</td>
                  <td className="py-2 text-gray-600">{b.dueDate}</td>
                  <td className="py-2 text-right">
                    <Money cents={b.amountCents} />
                  </td>
                  <td className="py-2">
                    <span className={`rounded px-1.5 py-0.5 text-xs ${b.status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>{b.status}</span>
                  </td>
                  <td className="py-2 text-right">
                    {b.status === 'unpaid' ? (
                      <>
                        <button type="button" onClick={() => setPayingBillId(b.id)} className="mr-2 text-xs font-medium text-brand-600 hover:underline">
                          Pay
                        </button>
                        <button type="button" onClick={() => handleDelete(b.id)} className="text-xs font-medium text-red-500 hover:underline">
                          Delete
                        </button>
                      </>
                    ) : (
                      <span className="text-xs text-gray-400">Journal #{b.paymentJournalEntryId}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <BillFormModal open={showBillModal} onClose={() => setShowBillModal(false)} onSaved={refresh} vendors={vendors} />
      <PayBillModal open={payingBillId !== null} onClose={() => setPayingBillId(null)} onPaid={refresh} billId={payingBillId} />
    </div>
  );
}
