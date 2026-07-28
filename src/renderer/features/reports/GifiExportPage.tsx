import { useState } from 'react';
import { useIpcQuery } from '../../hooks/useIpcQuery';
import { Money } from '../../components/Money';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function GifiExportPage() {
  const [asOfDate, setAsOfDate] = useState(todayIso());
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const { data, loading, error } = useIpcQuery(() => window.api.reports.gifiExport({ asOfDate }), [asOfDate]);

  async function handleExportCsv() {
    setExportMessage(null);
    const result = await window.api.reports.gifiExportCsv({ asOfDate });
    if (!result.ok) return setExportMessage(result.error);
    setExportMessage(result.data.saved ? `Saved to ${result.data.filePath}` : 'Export cancelled.');
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-4 flex items-center gap-3">
        <label className="text-sm text-gray-600">As of</label>
        <input type="date" className="rounded border border-gray-300 px-2 py-1.5 text-sm" value={asOfDate} onChange={(e) => setAsOfDate(e.target.value)} />
        <button type="button" onClick={handleExportCsv} className="ml-auto rounded bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700">
          Export CSV
        </button>
      </div>

      {exportMessage && <p className="mb-3 text-sm text-gray-600">{exportMessage}</p>}
      {error && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      {loading && <p className="text-sm text-gray-400">Loading…</p>}

      <p className="mb-4 text-xs text-gray-400">
        Import this CSV directly into your T2 tax software's GIFI screen. Need the software itself?{' '}
        <a href="https://profile.intuit.ca/" target="_blank" rel="noreferrer" className="text-brand-600 underline">
          Download ProFile
        </a>
        .
      </p>

      {data && data.unmappedAccounts.length > 0 && (
        <div className="mb-4 rounded border border-amber-300 bg-amber-50 p-3">
          <h3 className="text-sm font-semibold text-amber-800">Unmapped Accounts (no GIFI code)</h3>
          <p className="mb-2 text-xs text-amber-700">These accounts have activity but no GIFI code assigned. Assign one on the Chart of Accounts page before filing.</p>
          <ul className="space-y-1 text-sm text-amber-800">
            {data.unmappedAccounts.map((a) => (
              <li key={a.id}>
                {a.code} — {a.name}
              </li>
            ))}
          </ul>
        </div>
      )}

      {data && (
        <div className="overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="border-b border-gray-200 px-3 py-2 text-left font-medium text-gray-600">GIFI Code</th>
                <th className="border-b border-gray-200 px-3 py-2 text-left font-medium text-gray-600">Description</th>
                <th className="border-b border-gray-200 px-3 py-2 text-left font-medium text-gray-600">Statement</th>
                <th className="border-b border-gray-200 px-3 py-2 text-right font-medium text-gray-600">Amount</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row) => (
                <tr key={row.gifiCode} className="border-b border-gray-100 last:border-0">
                  <td className="px-3 py-1.5 tabular-nums">{row.gifiCode}</td>
                  <td className="px-3 py-1.5">
                    {row.description}
                    <div className="text-xs text-gray-400">{row.accounts.map((a) => a.account.code).join(', ')}</div>
                  </td>
                  <td className="px-3 py-1.5 text-gray-500">{row.statementType}</td>
                  <td className="px-3 py-1.5 text-right">
                    <Money cents={row.amountCents} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
