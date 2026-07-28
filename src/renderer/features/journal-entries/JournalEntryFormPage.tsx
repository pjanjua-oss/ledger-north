import { useEffect, useMemo, useRef, useState } from 'react';
import type { Account, TaxCode } from '@shared/domain/types';
import { hstPortionCents } from '@shared/domain/ledger/hstSummary';
import { Combobox } from '../../components/Combobox';
import { CurrencyInput } from '../../components/CurrencyInput';
import { Money } from '../../components/Money';
import { useUiStore } from '../../app/store/uiStore';

const TAX_CODE_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: '—' },
  { value: 'HST', label: 'HST 13%' },
  { value: 'NonHST', label: 'No HST' },
  { value: 'Manual', label: 'Manual HST' },
];

interface LineRow {
  key: string;
  lineId: number | null;
  accountId: number | null;
  debitCents: number;
  creditCents: number;
  description: string;
  taxCode: TaxCode | null;
  manualHstCents: number;
}

let rowKeyCounter = 0;
function newRow(): LineRow {
  rowKeyCounter += 1;
  return { key: `row-${rowKeyCounter}`, lineId: null, accountId: null, debitCents: 0, creditCents: 0, description: '', taxCode: null, manualHstCents: 0 };
}

/** For an already-posted line, the whole-entry Save Draft/Post flow isn't available, so entering
 * a Manual HST amount needs its own explicit "Link" action — same endpoint the dedicated Manual
 * HST Input page uses, just reachable inline here too. */
function ManualHstLinkCell({ lineId, initialCents }: { lineId: number; initialCents: number }) {
  const [valueCents, setValueCents] = useState(initialCents);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(initialCents > 0);
  const [error, setError] = useState<string | null>(null);

  async function handleLink() {
    setSaving(true);
    setError(null);
    const result = await window.api.journal.setManualHst({ lineId, manualHstCents: valueCents });
    setSaving(false);
    if (!result.ok) return setError(result.error);
    setSaved(true);
  }

  return (
    <div className="flex items-center gap-1">
      <div className="w-24">
        <CurrencyInput
          valueCents={valueCents}
          onChange={(cents) => {
            setValueCents(cents);
            setSaved(false);
          }}
        />
      </div>
      <button
        type="button"
        disabled={saving}
        onClick={handleLink}
        className="rounded bg-brand-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {saving ? '…' : saved ? 'Update' : 'Link'}
      </button>
      {error && <span className="text-[10px] text-red-600">{error}</span>}
    </div>
  );
}

export function JournalEntryFormPage({ id }: { id: number | 'new' }) {
  const setView = useUiStore((s) => s.setView);
  const [currentId, setCurrentId] = useState<number | 'new'>(id);
  const [status, setStatus] = useState<'draft' | 'posted' | 'void'>('draft');
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [memo, setMemo] = useState('');
  const [reference, setReference] = useState('');
  const [lines, setLines] = useState<LineRow[]>([newRow(), newRow()]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const lastRowAccountRef = useRef<HTMLInputElement | null>(null);
  const focusNewRowRef = useRef(false);

  useEffect(() => {
    window.api.accounts.list({ activeOnly: true }).then((r) => r.ok && setAccounts(r.data));
  }, []);

  useEffect(() => {
    if (typeof currentId !== 'number') return;
    window.api.journal.get(currentId).then((r) => {
      if (!r.ok) return setError(r.error);
      const entry = r.data;
      setEntryDate(entry.entryDate);
      setMemo(entry.memo ?? '');
      setReference(entry.reference ?? '');
      setStatus(entry.status);
      setLines(
        entry.lines.length > 0
          ? entry.lines.map((l) => ({
              key: `line-${l.id}`,
              lineId: l.id,
              accountId: l.accountId,
              debitCents: l.debitCents,
              creditCents: l.creditCents,
              description: l.description ?? '',
              taxCode: l.taxCode,
              manualHstCents: l.manualHstCents ?? 0,
            }))
          : [newRow(), newRow()],
      );
    });
  }, [currentId]);

  const totalDebitCents = lines.reduce((sum, l) => sum + l.debitCents, 0);
  const totalCreditCents = lines.reduce((sum, l) => sum + l.creditCents, 0);
  const isBalanced = totalDebitCents === totalCreditCents && totalDebitCents > 0;
  const editable = status === 'draft';

  const accountOptions = useMemo(
    () => accounts.map((a) => ({ value: String(a.id), label: a.name, sublabel: a.accountType })),
    [accounts],
  );

  function updateLine(key: string, patch: Partial<LineRow>) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  /** Enter on the last row appends a new one and jumps focus straight to its Account field, so a
   * whole entry can be typed without ever reaching for the mouse — matching a spreadsheet-style
   * row-at-a-time flow instead of clicking "+ Add line" each time. */
  function addRowAndFocus() {
    focusNewRowRef.current = true;
    setLines((prev) => [...prev, newRow()]);
  }

  useEffect(() => {
    if (focusNewRowRef.current) {
      focusNewRowRef.current = false;
      lastRowAccountRef.current?.focus();
    }
  }, [lines]);

  function buildPayload() {
    return {
      entryDate,
      memo: memo || null,
      reference: reference || null,
      lines: lines
        .filter((l) => l.accountId !== null && (l.debitCents > 0 || l.creditCents > 0))
        .map((l) => ({
          accountId: l.accountId as number,
          debitCents: l.debitCents,
          creditCents: l.creditCents,
          description: l.description || null,
          taxCode: l.taxCode,
          manualHstCents: l.taxCode === 'Manual' ? l.manualHstCents : null,
        })),
    };
  }

  async function persist(): Promise<number | null> {
    setError(null);
    const payload = buildPayload();
    if (currentId === 'new') {
      const result = await window.api.journal.create(payload);
      if (!result.ok) {
        setError(result.error);
        return null;
      }
      setCurrentId(result.data.id);
      setView({ kind: 'journalForm', id: result.data.id });
      return result.data.id;
    }
    const result = await window.api.journal.update({ id: currentId, patch: payload });
    if (!result.ok) {
      setError(result.error);
      return null;
    }
    return currentId;
  }

  async function handleSaveDraft() {
    setBusy(true);
    await persist();
    setBusy(false);
  }

  async function handlePost() {
    setBusy(true);
    const savedId = await persist();
    if (savedId !== null) {
      const result = await window.api.journal.post(savedId);
      if (!result.ok) setError(result.error);
      else setStatus('posted');
    }
    setBusy(false);
  }

  async function handleVoid() {
    if (currentId === 'new') return;
    setBusy(true);
    const result = await window.api.journal.void(currentId);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setStatus('void');
  }

  async function handleDelete() {
    if (currentId === 'new') return;
    setBusy(true);
    const result = await window.api.journal.delete(currentId);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setView({ kind: 'journalList' });
  }

  return (
    <div className="max-w-4xl">
      {error && <div className="mb-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

      <div className="mb-4 flex items-center gap-2">
        <button type="button" onClick={() => setView({ kind: 'journalList' })} className="text-sm text-brand-600 hover:underline">
          ← Back to Journal Entries
        </button>
        <span
          className={`ml-auto rounded px-2 py-0.5 text-xs ${
            status === 'posted' ? 'bg-green-100 text-green-700' : status === 'void' ? 'bg-gray-200 text-gray-600' : 'bg-amber-100 text-amber-700'
          }`}
        >
          {status}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3 rounded border border-gray-200 bg-white p-4">
        <label className="block text-sm">
          <span className="text-gray-600">Date</span>
          <input
            type="date"
            disabled={!editable}
            className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5 disabled:bg-gray-100"
            value={entryDate}
            onChange={(e) => setEntryDate(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          <span className="text-gray-600">Reference</span>
          <input
            disabled={!editable}
            className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5 disabled:bg-gray-100"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          <span className="text-gray-600">Memo</span>
          <input
            disabled={!editable}
            className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5 disabled:bg-gray-100"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
          />
        </label>
      </div>

      <div className="mt-4 overflow-x-auto rounded border border-gray-200 bg-white">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="border-b border-gray-200 px-3 py-2 text-left font-medium text-gray-600">Account</th>
              <th className="border-b border-gray-200 px-3 py-2 text-left font-medium text-gray-600">Description</th>
              <th className="border-b border-gray-200 px-3 py-2 text-right font-medium text-gray-600">Debit</th>
              <th className="border-b border-gray-200 px-3 py-2 text-right font-medium text-gray-600">Credit</th>
              <th className="border-b border-gray-200 px-3 py-2 text-left font-medium text-gray-600">Tax</th>
              <th className="border-b border-gray-200 px-3 py-2 text-right font-medium text-gray-600">HST</th>
              {editable && <th className="border-b border-gray-200 px-2 py-2" />}
            </tr>
          </thead>
          <tbody>
            {lines.map((line, index) => (
              <tr
                key={line.key}
                className="border-b border-gray-100 last:border-0"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && editable && index === lines.length - 1) {
                    e.preventDefault();
                    addRowAndFocus();
                  }
                }}
              >
                <td className="px-3 py-1.5">
                  <Combobox
                    ref={index === lines.length - 1 ? lastRowAccountRef : undefined}
                    options={accountOptions}
                    value={line.accountId !== null ? String(line.accountId) : null}
                    onChange={(v) => updateLine(line.key, { accountId: v ? Number(v) : null })}
                    placeholder="Select account…"
                  />
                </td>
                <td className="px-3 py-1.5">
                  <input
                    disabled={!editable}
                    className="w-full rounded border border-gray-300 px-2 py-1 disabled:bg-gray-100"
                    value={line.description}
                    onChange={(e) => updateLine(line.key, { description: e.target.value })}
                  />
                </td>
                <td className="w-32 px-3 py-1.5">
                  <CurrencyInput
                    valueCents={line.debitCents}
                    onChange={(cents) => updateLine(line.key, { debitCents: cents, creditCents: cents > 0 ? 0 : line.creditCents })}
                  />
                </td>
                <td className="w-32 px-3 py-1.5">
                  <CurrencyInput
                    valueCents={line.creditCents}
                    onChange={(cents) => updateLine(line.key, { creditCents: cents, debitCents: cents > 0 ? 0 : line.debitCents })}
                  />
                </td>
                <td className="w-32 px-2 py-1.5">
                  <select
                    disabled={status === 'void'}
                    className="w-full rounded border border-gray-300 px-1.5 py-1 text-sm disabled:bg-gray-100"
                    value={line.taxCode ?? ''}
                    onChange={async (e) => {
                      const nextTaxCode = (e.target.value || null) as LineRow['taxCode'];
                      updateLine(line.key, { taxCode: nextTaxCode, manualHstCents: nextTaxCode === 'Manual' ? line.manualHstCents : 0 });
                      // Posted (already-persisted) lines have no other save path, so tax-code
                      // changes here need to write straight through immediately.
                      if (status === 'posted' && line.lineId !== null) {
                        const result = await window.api.journal.setLineTaxCode({ lineId: line.lineId, taxCode: nextTaxCode });
                        if (!result.ok) setError(result.error);
                      }
                    }}
                  >
                    {TAX_CODE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="w-40 px-2 py-1.5 text-right">
                  {line.taxCode === 'HST' ? (
                    <span className="text-gray-600">
                      <Money cents={hstPortionCents(line.debitCents || line.creditCents)} />
                    </span>
                  ) : line.taxCode === 'Manual' ? (
                    status === 'posted' && line.lineId !== null ? (
                      <ManualHstLinkCell lineId={line.lineId} initialCents={line.manualHstCents} />
                    ) : (
                      <CurrencyInput valueCents={line.manualHstCents} onChange={(cents) => updateLine(line.key, { manualHstCents: cents })} />
                    )
                  ) : (
                    <span className="text-gray-300">—</span>
                  )}
                </td>
                {editable && (
                  <td className="px-2 py-1.5 text-center">
                    <button
                      type="button"
                      onClick={() => setLines((prev) => prev.filter((l) => l.key !== line.key))}
                      className="text-gray-400 hover:text-red-600"
                      aria-label="Remove line"
                    >
                      ✕
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-gray-50 font-medium">
              <td className="px-3 py-2" colSpan={2}>
                {editable && (
                  <button type="button" onClick={() => setLines((prev) => [...prev, newRow()])} className="text-sm text-brand-600 hover:underline">
                    + Add line
                  </button>
                )}
              </td>
              <td className="px-3 py-2 text-right">
                <Money cents={totalDebitCents} />
              </td>
              <td className="px-3 py-2 text-right">
                <Money cents={totalCreditCents} />
              </td>
              <td colSpan={2} />
              {editable && <td />}
            </tr>
          </tfoot>
        </table>
      </div>

      {editable && (
        <p className="mt-2 text-xs text-gray-400">
          Tip: type an account name and press Tab or Enter to pick it — no need to click. Press Enter on the last line to add another.
        </p>
      )}

      {!isBalanced && (
        <p className="mt-2 text-sm text-amber-600">
          Entry is not balanced (difference: <Money cents={totalDebitCents - totalCreditCents} />). Posting is disabled until debits equal credits.
        </p>
      )}

      <div className="mt-4 flex gap-2">
        {editable && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={handleSaveDraft}
              className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={busy || !isBalanced}
              onClick={handlePost}
              className="rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              Post
            </button>
            {currentId !== 'new' && (
              <button type="button" disabled={busy} onClick={handleDelete} className="ml-auto rounded px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
                Delete Draft
              </button>
            )}
          </>
        )}
        {status === 'posted' && (
          <button type="button" disabled={busy} onClick={handleVoid} className="rounded border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
            Void Entry
          </button>
        )}
      </div>
    </div>
  );
}
