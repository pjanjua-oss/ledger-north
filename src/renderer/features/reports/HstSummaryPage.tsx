import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useIpcQuery } from '../../hooks/useIpcQuery';
import { Money, formatCents } from '../../components/Money';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
function yearStartIso(): string {
  return `${todayIso().slice(0, 4)}-01-01`;
}

function PeriodTable({ title, rows }: { title: string; rows: { period: string; collectedCents: number; itcCents: number; netPayableCents: number }[] }) {
  return (
    <div className="rounded border border-gray-200 bg-white">
      <h3 className="border-b border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700">{title}</h3>
      <table className="w-full border-collapse text-sm">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-3 py-1.5 text-left font-medium text-gray-600">Period</th>
            <th className="px-3 py-1.5 text-right font-medium text-gray-600">HST Collected</th>
            <th className="px-3 py-1.5 text-right font-medium text-gray-600">ITC (Paid)</th>
            <th className="px-3 py-1.5 text-right font-medium text-gray-600">Net Payable</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={4} className="px-3 py-4 text-center text-gray-400">
                No HST-tagged activity in this range.
              </td>
            </tr>
          )}
          {rows.map((row) => (
            <tr key={row.period} className="border-b border-gray-100 last:border-0">
              <td className="px-3 py-1.5">{row.period}</td>
              <td className="px-3 py-1.5 text-right">
                <Money cents={row.collectedCents} />
              </td>
              <td className="px-3 py-1.5 text-right">
                <Money cents={row.itcCents} />
              </td>
              <td className={`px-3 py-1.5 text-right font-medium ${row.netPayableCents < 0 ? 'text-green-600' : ''}`}>
                <Money cents={row.netPayableCents} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function HstSummaryPage() {
  const [periodStart, setPeriodStart] = useState(yearStartIso());
  const [periodEnd, setPeriodEnd] = useState(todayIso());

  const { data, loading, error } = useIpcQuery(() => window.api.reports.hstSummary({ periodStart, periodEnd }), [periodStart, periodEnd]);

  const totals = useMemo(() => {
    if (!data) return null;
    const collectedCents = data.monthly.reduce((s, m) => s + m.collectedCents, 0);
    const itcCents = data.monthly.reduce((s, m) => s + m.itcCents, 0);
    return { collectedCents, itcCents, netPayableCents: collectedCents - itcCents };
  }, [data]);

  const collectedRows = data?.byAccount.filter((r) => r.direction === 'collected') ?? [];
  const itcRows = data?.byAccount.filter((r) => r.direction === 'itc') ?? [];

  return (
    <div className="max-w-5xl">
      <div className="mb-4 rounded border border-gold-200 bg-gold-50 px-3 py-2 text-sm text-gold-800">
        This estimates HST at a flat 13%, assuming each "HST 13%"-tagged amount is entered tax-inclusive. Lines tagged
        "Manual HST" are <strong>excluded</strong> from these totals and listed below for you to calculate and enter
        by hand. This is a bookkeeping estimate, not a filing-ready CRA remittance figure — confirm actual amounts
        with your accountant before remitting.
      </div>

      <div className="mb-4 flex items-center gap-3">
        <label className="text-sm text-gray-600">Period</label>
        <input type="date" className="rounded border border-gray-300 px-2 py-1.5 text-sm" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} />
        <span className="text-sm text-gray-400">to</span>
        <input type="date" className="rounded border border-gray-300 px-2 py-1.5 text-sm" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} />
      </div>

      {error && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      {loading && <p className="text-sm text-gray-400">Loading…</p>}

      {data && totals && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded border border-gray-200 bg-white p-4">
              <div className="text-xs uppercase tracking-wide text-gray-400">HST Collected (Sales)</div>
              <div className="mt-1 text-xl font-semibold text-gray-900">
                <Money cents={totals.collectedCents} />
              </div>
            </div>
            <div className="rounded border border-gray-200 bg-white p-4">
              <div className="text-xs uppercase tracking-wide text-gray-400">ITC (HST Paid on Purchases)</div>
              <div className="mt-1 text-xl font-semibold text-gray-900">
                <Money cents={totals.itcCents} />
              </div>
            </div>
            <div className="rounded border border-gray-200 bg-white p-4">
              <div className="text-xs uppercase tracking-wide text-gray-400">Net HST Payable</div>
              <div className={`mt-1 text-xl font-semibold ${totals.netPayableCents < 0 ? 'text-green-600' : 'text-gray-900'}`}>
                <Money cents={totals.netPayableCents} />
              </div>
              {totals.netPayableCents < 0 && <div className="text-xs text-green-600">Refund position</div>}
            </div>
          </div>

          {data.manualReviewLines.length > 0 && (
            <div className="rounded border border-amber-300 bg-amber-50 p-4">
              <h3 className="text-sm font-semibold text-amber-800">Needs Manual HST Calculation ({data.manualReviewLines.length})</h3>
              <p className="mb-2 text-xs text-amber-700">
                These transactions were tagged "Manual HST" — often mixed-supply purchases (e.g. wholesale/cash-and-carry
                invoices with both taxable and zero-rated items). Calculate the actual HST from the source invoice and
                record it separately.
              </p>
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="text-left text-xs text-amber-700">
                    <th className="py-1 pr-3">Date</th>
                    <th className="py-1 pr-3">Account</th>
                    <th className="py-1 pr-3">Description</th>
                    <th className="py-1 pr-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {data.manualReviewLines.map((line, i) => (
                    <tr key={i} className="border-t border-amber-200">
                      <td className="py-1 pr-3 tabular-nums">{line.entryDate}</td>
                      <td className="py-1 pr-3">{line.account.name}</td>
                      <td className="py-1 pr-3">{line.description ?? '—'}</td>
                      <td className="py-1 pr-3 text-right">
                        <Money cents={line.baseAmountCents} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="rounded border border-gray-200 bg-white p-4" style={{ height: 320 }}>
            <h3 className="mb-2 text-sm font-semibold text-gray-700">Monthly Trend</h3>
            <ResponsiveContainer width="100%" height="90%">
              <BarChart data={data.monthly} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={(v: number) => `$${Math.round(v / 100)}`} tick={{ fontSize: 12 }} width={56} />
                <Tooltip formatter={(value) => formatCents(Number(value))} />
                <Legend />
                <Bar dataKey="collectedCents" name="HST Collected" fill="#2f9d5c" radius={[3, 3, 0, 0]} />
                <Bar dataKey="itcCents" name="ITC (Paid)" fill="#e9c25c" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <PeriodTable title="Quarterly Summary" rows={data.quarterly} />
          <PeriodTable title="Annual Summary" rows={data.annual} />

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded border border-gray-200 bg-white">
              <h3 className="border-b border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700">HST Collected — by Account (Sales)</h3>
              <table className="w-full border-collapse text-sm">
                <tbody>
                  {collectedRows.length === 0 && (
                    <tr>
                      <td className="px-3 py-3 text-center text-gray-400">None in this range.</td>
                    </tr>
                  )}
                  {collectedRows.map((row) => (
                    <tr key={row.account.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-1.5">{row.account.name}</td>
                      <td className="px-3 py-1.5 text-right">
                        <Money cents={row.hstCents} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="rounded border border-gray-200 bg-white">
              <h3 className="border-b border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700">ITC — by Account (Purchases/Invoices)</h3>
              <table className="w-full border-collapse text-sm">
                <tbody>
                  {itcRows.length === 0 && (
                    <tr>
                      <td className="px-3 py-3 text-center text-gray-400">None in this range.</td>
                    </tr>
                  )}
                  {itcRows.map((row) => (
                    <tr key={row.account.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-1.5">{row.account.name}</td>
                      <td className="px-3 py-1.5 text-right">
                        <Money cents={row.hstCents} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
