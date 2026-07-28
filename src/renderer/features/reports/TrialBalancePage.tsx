import { useState } from 'react';
import { useIpcQuery } from '../../hooks/useIpcQuery';
import { Money } from '../../components/Money';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function TrialBalancePage() {
  const [asOfDate, setAsOfDate] = useState(todayIso());
  const { data, loading, error } = useIpcQuery(() => window.api.reports.trialBalance({ asOfDate }), [asOfDate]);

  return (
    <div className="max-w-3xl">
      <div className="mb-4 flex items-center gap-2">
        <label className="text-sm text-gray-600">As of</label>
        <input type="date" className="rounded border border-gray-300 px-2 py-1.5 text-sm" value={asOfDate} onChange={(e) => setAsOfDate(e.target.value)} />
      </div>

      {error && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      {loading && <p className="text-sm text-gray-400">Loading…</p>}

      {data && (
        <div className="overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="border-b border-gray-200 px-3 py-2 text-left font-medium text-gray-600">Code</th>
                <th className="border-b border-gray-200 px-3 py-2 text-left font-medium text-gray-600">Account</th>
                <th className="border-b border-gray-200 px-3 py-2 text-right font-medium text-gray-600">Debit</th>
                <th className="border-b border-gray-200 px-3 py-2 text-right font-medium text-gray-600">Credit</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row) => (
                <tr key={row.account.id} className="border-b border-gray-100 last:border-0">
                  <td className="px-3 py-1.5 tabular-nums text-gray-500">{row.account.code}</td>
                  <td className="px-3 py-1.5">{row.account.name}</td>
                  <td className="px-3 py-1.5 text-right">{row.debitCents > 0 && <Money cents={row.debitCents} />}</td>
                  <td className="px-3 py-1.5 text-right">{row.creditCents > 0 && <Money cents={row.creditCents} />}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-gray-50 font-semibold">
                <td className="px-3 py-2" colSpan={2}>
                  Total
                </td>
                <td className="px-3 py-2 text-right">
                  <Money cents={data.totalDebitCents} />
                </td>
                <td className="px-3 py-2 text-right">
                  <Money cents={data.totalCreditCents} />
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {data && (
        <p className={`mt-2 text-sm ${data.isBalanced ? 'text-green-600' : 'text-red-600'}`}>
          {data.isBalanced ? 'Debits equal credits.' : 'Debits and credits do not match — investigate before filing.'}
        </p>
      )}
    </div>
  );
}
