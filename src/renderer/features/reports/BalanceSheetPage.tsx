import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Section } from '@shared/domain/ledger/sectionHelpers';
import { useIpcQuery } from '../../hooks/useIpcQuery';
import { Money, formatCents } from '../../components/Money';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function SectionTable({ section, showComparative }: { section: Section; showComparative: boolean }) {
  return (
    <table className="w-full border-collapse text-sm">
      <tbody>
        {section.lines.map((line) => (
          <tr key={line.account.id} className="border-b border-gray-100 last:border-0">
            <td className="px-3 py-1.5 text-gray-500">{line.account.code || '—'}</td>
            <td className="px-3 py-1.5">{line.account.name}</td>
            <td className="px-3 py-1.5 text-right">
              <Money cents={line.amountCents} />
            </td>
            {showComparative && (
              <td className="px-3 py-1.5 text-right text-gray-500">
                <Money cents={line.comparativeAmountCents ?? 0} />
              </td>
            )}
          </tr>
        ))}
        <tr className="bg-gray-50 font-semibold">
          <td className="px-3 py-2" colSpan={2}>
            Total {section.label}
          </td>
          <td className="px-3 py-2 text-right">
            <Money cents={section.totalCents} />
          </td>
          {showComparative && (
            <td className="px-3 py-2 text-right">
              <Money cents={section.comparativeTotalCents ?? 0} />
            </td>
          )}
        </tr>
      </tbody>
    </table>
  );
}

export function BalanceSheetPage() {
  const [asOfDate, setAsOfDate] = useState(todayIso());
  const [compare, setCompare] = useState(false);
  const [comparativeDate, setComparativeDate] = useState('');

  const { data, loading, error } = useIpcQuery(
    () => window.api.reports.balanceSheet({ asOfDate, comparativeDate: compare ? comparativeDate || undefined : undefined }),
    [asOfDate, compare, comparativeDate],
  );

  const showComparative = compare && !!data?.comparativeDate;

  const compositionData = useMemo(() => {
    if (!data) return [];
    return [
      { name: 'Assets', amountCents: data.assets.totalCents, fill: '#2f9d5c' },
      { name: 'Liabilities', amountCents: data.liabilities.totalCents, fill: '#e9c25c' },
      { name: 'Equity', amountCents: data.equity.totalCents, fill: '#875417' },
    ];
  }, [data]);

  return (
    <div className="max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="text-sm text-gray-600">As of</label>
        <input type="date" className="rounded border border-gray-300 px-2 py-1.5 text-sm" value={asOfDate} onChange={(e) => setAsOfDate(e.target.value)} />
        <label className="flex items-center gap-1.5 text-sm text-gray-600">
          <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} />
          Compare to
        </label>
        {compare && (
          <input type="date" className="rounded border border-gray-300 px-2 py-1.5 text-sm" value={comparativeDate} onChange={(e) => setComparativeDate(e.target.value)} />
        )}
      </div>

      {error && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      {loading && <p className="text-sm text-gray-400">Loading…</p>}

      {data && (
        <div className="space-y-4">
          <div className="rounded border border-gray-200 bg-white p-4">
            <h3 className="mb-2 text-sm font-semibold text-gray-700">Composition</h3>
            <div style={{ height: 140 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={compositionData} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" horizontal={false} />
                  <XAxis type="number" tickFormatter={(v: number) => `$${Math.round(v / 100)}`} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(value) => formatCents(Number(value))} />
                  <Bar dataKey="amountCents" radius={[0, 3, 3, 0]}>
                    {compositionData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="rounded border border-gray-200 bg-white">
            <h3 className="border-b border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700">Assets</h3>
            <SectionTable section={data.assets} showComparative={showComparative} />
          </div>
          <div className="rounded border border-gray-200 bg-white">
            <h3 className="border-b border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700">Liabilities</h3>
            <SectionTable section={data.liabilities} showComparative={showComparative} />
          </div>
          <div className="rounded border border-gray-200 bg-white">
            <h3 className="border-b border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700">Equity</h3>
            <SectionTable section={data.equity} showComparative={showComparative} />
          </div>
          <div className="rounded border border-gray-200 bg-white p-3 text-right text-base font-semibold">
            Total Liabilities &amp; Equity: <Money cents={data.totalLiabilitiesAndEquityCents} />
          </div>
          <p className={`text-sm ${data.isBalanced ? 'text-green-600' : 'text-red-600'}`}>
            {data.isBalanced ? 'Assets = Liabilities + Equity.' : 'Balance sheet does not balance — investigate before filing.'}
          </p>
        </div>
      )}
    </div>
  );
}
