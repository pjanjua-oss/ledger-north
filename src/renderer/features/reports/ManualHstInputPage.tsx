import { useEffect, useState } from 'react';
import { useIpcQuery } from '../../hooks/useIpcQuery';
import { CurrencyInput } from '../../components/CurrencyInput';
import { Money } from '../../components/Money';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

interface RowState {
  valueCents: number;
  saving: boolean;
  saved: boolean;
  error: string | null;
}

export function ManualHstInputPage() {
  const [periodStart, setPeriodStart] = useState('2000-01-01');
  const [periodEnd, setPeriodEnd] = useState(todayIso());

  const { data, loading, error, reload } = useIpcQuery(() => window.api.reports.hstSummary({ periodStart, periodEnd }), [periodStart, periodEnd]);

  const [rowState, setRowState] = useState<Record<number, RowState>>({});

  useEffect(() => {
    if (!data) return;
    setRowState((prev) => {
      const next = { ...prev };
      for (const line of data.manualReviewLines) {
        if (!next[line.lineId]) {
          next[line.lineId] = { valueCents: line.manualHstCents ?? 0, saving: false, saved: line.manualHstCents !== null, error: null };
        }
      }
      return next;
    });
  }, [data]);

  const pending = data?.manualReviewLines.filter((l) => l.manualHstCents === null) ?? [];
  const entered = data?.manualReviewLines.filter((l) => l.manualHstCents !== null) ?? [];

  async function handleSave(lineId: number) {
    const state = rowState[lineId];
    if (!state) return;
    setRowState((prev) => ({ ...prev, [lineId]: { ...prev[lineId], saving: true, error: null } }));
    const result = await window.api.journal.setManualHst({ lineId, manualHstCents: state.valueCents });
    if (!result.ok) {
      setRowState((prev) => ({ ...prev, [lineId]: { ...prev[lineId], saving: false, error: result.error } }));
      return;
    }
    setRowState((prev) => ({ ...prev, [lineId]: { ...prev[lineId], saving: false, saved: true, error: null } }));
    reload();
  }

  function renderTable(lines: typeof pending) {
    return (
      <table className="w-full border-collapse text-sm">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-3 py-1.5 text-left font-medium text-gray-600">Date</th>
            <th className="px-3 py-1.5 text-left font-medium text-gray-600">Account</th>
            <th className="px-3 py-1.5 text-left font-medium text-gray-600">Description</th>
            <th className="px-3 py-1.5 text-right font-medium text-gray-600">Invoice Amount</th>
            <th className="px-3 py-1.5 text-right font-medium text-gray-600">Entered HST</th>
            <th className="px-3 py-1.5" />
          </tr>
        </thead>
        <tbody>
          {lines.length === 0 && (
            <tr>
              <td colSpan={6} className="px-3 py-4 text-center text-gray-400">
                None.
              </td>
            </tr>
          )}
          {lines.map((line) => {
            const state = rowState[line.lineId];
            return (
              <tr key={line.lineId} className="border-b border-gray-100 last:border-0">
                <td className="px-3 py-1.5 tabular-nums">{line.entryDate}</td>
                <td className="px-3 py-1.5">{line.account.name}</td>
                <td className="px-3 py-1.5">{line.description ?? '—'}</td>
                <td className="px-3 py-1.5 text-right">
                  <Money cents={line.baseAmountCents} />
                </td>
                <td className="w-32 px-3 py-1.5">
                  {state && (
                    <CurrencyInput
                      valueCents={state.valueCents}
                      onChange={(cents) => setRowState((prev) => ({ ...prev, [line.lineId]: { ...prev[line.lineId], valueCents: cents, saved: false } }))}
                    />
                  )}
                </td>
                <td className="px-3 py-1.5">
                  <button
                    type="button"
                    disabled={state?.saving}
                    onClick={() => handleSave(line.lineId)}
                    className="rounded bg-brand-600 px-3 py-1 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50"
                  >
                    {state?.saved ? 'Update' : 'Link'}
                  </button>
                  {state?.error && <div className="mt-1 text-xs text-red-600">{state.error}</div>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }

  return (
    <div className="max-w-4xl">
      <div className="mb-4 rounded border border-gold-200 bg-gold-50 px-3 py-2 text-sm text-gold-800">
        Every transaction tagged "Manual HST" lands here. Calculate the real HST from the source invoice and enter it
        below — once linked, it's included in HST Payable and HST Reconciliation exactly as entered, no flat-rate
        assumption applied.
      </div>

      <div className="mb-4 flex items-center gap-3">
        <label className="text-sm text-gray-600">From</label>
        <input type="date" className="rounded border border-gray-300 px-2 py-1.5 text-sm" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} />
        <span className="text-sm text-gray-400">to</span>
        <input type="date" className="rounded border border-gray-300 px-2 py-1.5 text-sm" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} />
      </div>

      {error && <div className="mb-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      {loading && <p className="text-sm text-gray-400">Loading…</p>}

      {data && (
        <div className="space-y-4">
          <div className="rounded border border-amber-300 bg-white">
            <h3 className="border-b border-amber-200 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800">
              Needs Calculation ({pending.length})
            </h3>
            {renderTable(pending)}
          </div>

          <div className="rounded border border-gray-200 bg-white">
            <h3 className="border-b border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700">Already Linked ({entered.length})</h3>
            {renderTable(entered)}
          </div>
        </div>
      )}
    </div>
  );
}
