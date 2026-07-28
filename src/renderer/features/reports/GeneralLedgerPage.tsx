import { useEffect, useState } from 'react';
import type { Account } from '@shared/domain/types';
import { Combobox } from '../../components/Combobox';
import { Money } from '../../components/Money';
import { AccountQuickTabs } from '../../components/AccountQuickTabs';
import { useIpcQuery } from '../../hooks/useIpcQuery';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
function yearStartIso(): string {
  return `${todayIso().slice(0, 4)}-01-01`;
}

export function GeneralLedgerPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountId, setAccountId] = useState<number | null>(null);
  const [dateFrom, setDateFrom] = useState(yearStartIso());
  const [dateTo, setDateTo] = useState(todayIso());

  useEffect(() => {
    window.api.accounts.list({ activeOnly: true }).then((r) => r.ok && setAccounts(r.data));
  }, []);

  const { data, loading, error } = useIpcQuery(
    () => (accountId ? window.api.reports.generalLedger({ accountId, dateFrom, dateTo }) : Promise.resolve({ ok: true as const, data: undefined })),
    [accountId, dateFrom, dateTo],
  );

  return (
    <div className="max-w-3xl">
      <AccountQuickTabs selectedAccountId={accountId} onSelect={setAccountId} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="w-72">
          <Combobox
            options={accounts.map((a) => ({ value: String(a.id), label: a.name, sublabel: a.accountType }))}
            value={accountId !== null ? String(accountId) : null}
            onChange={(v) => setAccountId(v ? Number(v) : null)}
            placeholder="Select an account…"
          />
        </div>
        <input type="date" className="rounded border border-gray-300 px-2 py-1.5 text-sm" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        <span className="text-sm text-gray-400">to</span>
        <input type="date" className="rounded border border-gray-300 px-2 py-1.5 text-sm" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
      </div>

      {!accountId && <p className="text-sm text-gray-400">Choose an account to view its ledger.</p>}
      {error && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      {loading && accountId && <p className="text-sm text-gray-400">Loading…</p>}

      {data && (
        <div className="overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="border-b border-gray-200 px-3 py-2 text-left font-medium text-gray-600">Date</th>
                <th className="border-b border-gray-200 px-3 py-2 text-left font-medium text-gray-600">Description</th>
                <th className="border-b border-gray-200 px-3 py-2 text-right font-medium text-gray-600">Debit</th>
                <th className="border-b border-gray-200 px-3 py-2 text-right font-medium text-gray-600">Credit</th>
                <th className="border-b border-gray-200 px-3 py-2 text-right font-medium text-gray-600">Balance</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-gray-100 bg-gray-50">
                <td className="px-3 py-1.5" colSpan={4}>
                  Opening Balance
                </td>
                <td className="px-3 py-1.5 text-right">
                  <Money cents={data.openingBalanceCents} />
                </td>
              </tr>
              {data.lines.map((line, i) => (
                <tr key={i} className="border-b border-gray-100 last:border-0">
                  <td className="px-3 py-1.5">{line.entryDate}</td>
                  <td className="px-3 py-1.5">{line.description ?? line.memo ?? '—'}</td>
                  <td className="px-3 py-1.5 text-right">{line.debitCents > 0 && <Money cents={line.debitCents} />}</td>
                  <td className="px-3 py-1.5 text-right">{line.creditCents > 0 && <Money cents={line.creditCents} />}</td>
                  <td className="px-3 py-1.5 text-right">
                    <Money cents={line.runningBalanceCents} />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-gray-50 font-semibold">
                <td className="px-3 py-2" colSpan={4}>
                  Closing Balance
                </td>
                <td className="px-3 py-2 text-right">
                  <Money cents={data.closingBalanceCents} />
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
