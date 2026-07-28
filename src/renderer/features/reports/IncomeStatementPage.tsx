import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Section } from '@shared/domain/ledger/sectionHelpers';
import { useIpcQuery } from '../../hooks/useIpcQuery';
import { Money, formatCents } from '../../components/Money';

const EXPENSE_BAR_COLORS = ['#217d48', '#4fb877', '#82d29e', '#c98f1f', '#dfa931', '#e9c25c', '#875417', '#194f33'];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
function yearStartIso(): string {
  return `${todayIso().slice(0, 4)}-01-01`;
}

function SectionTable({ section, showComparative }: { section: Section; showComparative: boolean }) {
  return (
    <table className="w-full border-collapse text-sm">
      <tbody>
        {section.lines.map((line) => (
          <tr key={line.account.id} className="border-b border-gray-100 last:border-0">
            <td className="px-3 py-1.5 text-gray-500">{line.account.code}</td>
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

export function IncomeStatementPage() {
  const [periodStart, setPeriodStart] = useState(yearStartIso());
  const [periodEnd, setPeriodEnd] = useState(todayIso());
  const [compare, setCompare] = useState(false);
  const [comparativeStart, setComparativeStart] = useState('');
  const [comparativeEnd, setComparativeEnd] = useState('');

  const { data, loading, error } = useIpcQuery(
    () =>
      window.api.reports.incomeStatement({
        periodStart,
        periodEnd,
        comparativeStart: compare ? comparativeStart || undefined : undefined,
        comparativeEnd: compare ? comparativeEnd || undefined : undefined,
      }),
    [periodStart, periodEnd, compare, comparativeStart, comparativeEnd],
  );

  const showComparative = compare && !!data?.comparativeStart;

  const expenseChartData = useMemo(() => {
    if (!data) return [];
    return [...data.expenses.lines]
      .sort((a, b) => b.amountCents - a.amountCents)
      .slice(0, 8)
      .map((line) => ({ name: line.account.name, amountCents: line.amountCents }));
  }, [data]);

  return (
    <div className="max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="text-sm text-gray-600">Period</label>
        <input type="date" className="rounded border border-gray-300 px-2 py-1.5 text-sm" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} />
        <span className="text-sm text-gray-400">to</span>
        <input type="date" className="rounded border border-gray-300 px-2 py-1.5 text-sm" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} />
        <label className="flex items-center gap-1.5 text-sm text-gray-600">
          <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} />
          Compare to
        </label>
        {compare && (
          <>
            <input type="date" className="rounded border border-gray-300 px-2 py-1.5 text-sm" value={comparativeStart} onChange={(e) => setComparativeStart(e.target.value)} />
            <span className="text-sm text-gray-400">to</span>
            <input type="date" className="rounded border border-gray-300 px-2 py-1.5 text-sm" value={comparativeEnd} onChange={(e) => setComparativeEnd(e.target.value)} />
          </>
        )}
      </div>

      {error && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      {loading && <p className="text-sm text-gray-400">Loading…</p>}

      {data && (
        <div className="space-y-4">
          {expenseChartData.length > 0 && (
            <div className="rounded border border-gray-200 bg-white p-4">
              <h3 className="mb-2 text-sm font-semibold text-gray-700">Top Expense Categories</h3>
              <div style={{ height: Math.max(120, expenseChartData.length * 32) }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={expenseChartData} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eee" horizontal={false} />
                    <XAxis type="number" tickFormatter={(v: number) => `$${Math.round(v / 100)}`} tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="name" width={160} tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(value) => formatCents(Number(value))} />
                    <Bar dataKey="amountCents" radius={[0, 3, 3, 0]}>
                      {expenseChartData.map((_, i) => (
                        <Cell key={i} fill={EXPENSE_BAR_COLORS[i % EXPENSE_BAR_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
          <div className="rounded border border-gray-200 bg-white">
            <h3 className="border-b border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700">Revenue</h3>
            <SectionTable section={data.revenue} showComparative={showComparative} />
          </div>
          <div className="rounded border border-gray-200 bg-white">
            <h3 className="border-b border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700">Expenses</h3>
            <SectionTable section={data.expenses} showComparative={showComparative} />
          </div>
          <div className="rounded border border-gray-200 bg-white p-3 text-right text-base font-semibold">
            Net Income: <Money cents={data.netIncomeCents} />
          </div>
        </div>
      )}
    </div>
  );
}
