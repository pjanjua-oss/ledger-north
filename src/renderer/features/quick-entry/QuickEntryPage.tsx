import { useEffect, useMemo, useState } from 'react';
import type { Account, TaxCode } from '@shared/domain/types';
import { BUSINESS_TYPE_EXPENSE_CATEGORIES } from '@shared/domain/businessTypes';
import { Combobox } from '../../components/Combobox';
import { CurrencyInput } from '../../components/CurrencyInput';
import { useUiStore, type QuickEntryType } from '../../app/store/uiStore';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

const TAX_CODE_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: '—' },
  { value: 'HST', label: 'HST 13%' },
  { value: 'NonHST', label: 'No HST' },
  { value: 'Manual', label: 'Manual HST' },
];

const COPY: Record<QuickEntryType, { title: string; moneyLabel: string; categoryLabel: string; verb: string }> = {
  expense: {
    title: 'New Expense',
    moneyLabel: 'Paid From',
    categoryLabel: 'Expense Category',
    verb: 'expense',
  },
  income: {
    title: 'New Sale / Income',
    moneyLabel: 'Deposited To',
    categoryLabel: 'Income Category',
    verb: 'sale',
  },
  transfer: {
    title: 'Transfer',
    moneyLabel: 'From Account',
    categoryLabel: 'To Account',
    verb: 'transfer',
  },
};

/** A transfer moves money between balance-sheet accounts (bank-to-bank, paying down a credit
 * card, an owner's draw/contribution) rather than categorizing it as income or an expense — so
 * both sides pick from the same broader list instead of Expense/Revenue accounts. */
function isTransferEligible(accountType: Account['accountType']): boolean {
  return accountType === 'Asset' || accountType === 'Liability' || accountType === 'Equity';
}

export function QuickEntryPage({ type }: { type: QuickEntryType }) {
  const setView = useUiStore((s) => s.setView);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [suggestedNames, setSuggestedNames] = useState<Set<string>>(new Set());
  const [entryDate, setEntryDate] = useState(todayIso());
  const [moneyAccountId, setMoneyAccountId] = useState<number | null>(null);
  const [categoryAccountId, setCategoryAccountId] = useState<number | null>(null);
  const [amountCents, setAmountCents] = useState(0);
  const [taxCode, setTaxCode] = useState<TaxCode | null>(null);
  const [manualHstCents, setManualHstCents] = useState(0);
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const copy = COPY[type];

  useEffect(() => {
    window.api.company.get().then((r) => {
      if (!r.ok) return;
      const categories = BUSINESS_TYPE_EXPENSE_CATEGORIES[r.data.businessType ?? 'general'] ?? [];
      setSuggestedNames(new Set(categories.map((c) => c.name.toLowerCase())));
    });
  }, []);

  useEffect(() => {
    window.api.accounts.list({ activeOnly: true }).then((r) => r.ok && setAccounts(r.data));
    // Switching between Expense/Sale keeps the money account (usually the same bank account)
    // but clears the category, since expense and revenue accounts are different lists.
    setCategoryAccountId(null);
    setTaxCode(null);
    setManualHstCents(0);
    setError(null);
    setSavedMessage(null);
  }, [type]);

  const moneyAccountOptions = useMemo(
    () =>
      accounts
        .filter((a) => (type === 'transfer' ? isTransferEligible(a.accountType) : a.accountType === 'Asset' || a.accountType === 'Liability'))
        .map((a) => ({ value: String(a.id), label: a.name, sublabel: a.accountType })),
    [accounts, type],
  );

  const categoryAccountOptions = useMemo(() => {
    const eligible = accounts.filter((a) =>
      type === 'transfer' ? isTransferEligible(a.accountType) : a.accountType === (type === 'expense' ? 'Expense' : 'Revenue'),
    );
    const isSuggested = (a: Account) => suggestedNames.has(a.name.toLowerCase());
    // Suggested-for-this-business accounts sort first (starred) — nothing is ever hidden, every
    // eligible account stays in the list either way.
    const sorted = type === 'expense' ? [...eligible].sort((a, b) => Number(isSuggested(b)) - Number(isSuggested(a))) : eligible;
    return sorted.map((a) => ({
      value: String(a.id),
      label: isSuggested(a) ? `★ ${a.name}` : a.name,
      sublabel: a.accountSubtype ?? a.accountType,
    }));
  }, [accounts, type, suggestedNames]);

  const canSave = moneyAccountId !== null && categoryAccountId !== null && amountCents > 0 && moneyAccountId !== categoryAccountId;

  async function handleSave() {
    if (!canSave || moneyAccountId === null || categoryAccountId === null) return;
    setBusy(true);
    setError(null);
    setSavedMessage(null);

    const manualHst = taxCode === 'Manual' ? manualHstCents : null;
    const lines =
      type === 'transfer'
        ? [
            { accountId: categoryAccountId, debitCents: amountCents, creditCents: 0, description: description || null },
            { accountId: moneyAccountId, debitCents: 0, creditCents: amountCents, description: description || null },
          ]
        : type === 'expense'
        ? [
            { accountId: categoryAccountId, debitCents: amountCents, creditCents: 0, description: description || null, taxCode, manualHstCents: manualHst },
            { accountId: moneyAccountId, debitCents: 0, creditCents: amountCents, description: description || null },
          ]
        : [
            { accountId: moneyAccountId, debitCents: amountCents, creditCents: 0, description: description || null },
            { accountId: categoryAccountId, debitCents: 0, creditCents: amountCents, description: description || null, taxCode, manualHstCents: manualHst },
          ];

    const createResult = await window.api.journal.create({ entryDate, memo: description || null, reference: null, lines });
    if (!createResult.ok) {
      setBusy(false);
      return setError(createResult.error);
    }
    const postResult = await window.api.journal.post(createResult.data.id);
    setBusy(false);
    if (!postResult.ok) return setError(postResult.error);

    setSavedMessage(`Saved ${copy.verb} of $${(amountCents / 100).toFixed(2)}.`);
    setAmountCents(0);
    setDescription('');
    setCategoryAccountId(null);
    setTaxCode(null);
    setManualHstCents(0);
  }

  return (
    <div className="max-w-lg">
      <div className="mb-4 flex gap-2">
        <button
          type="button"
          onClick={() => setView({ kind: 'quickEntry', type: 'expense' })}
          className={`rounded px-3 py-1.5 text-sm font-medium ${type === 'expense' ? 'bg-brand-600 text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-50'}`}
        >
          Expense
        </button>
        <button
          type="button"
          onClick={() => setView({ kind: 'quickEntry', type: 'income' })}
          className={`rounded px-3 py-1.5 text-sm font-medium ${type === 'income' ? 'bg-brand-600 text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-50'}`}
        >
          Sale / Income
        </button>
        <button
          type="button"
          onClick={() => setView({ kind: 'quickEntry', type: 'transfer' })}
          className={`rounded px-3 py-1.5 text-sm font-medium ${type === 'transfer' ? 'bg-brand-600 text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-50'}`}
        >
          Transfer
        </button>
        <button type="button" onClick={() => setView({ kind: 'journalList' })} className="ml-auto text-sm text-brand-600 hover:underline">
          Need a multi-line entry? Use Journal Entries →
        </button>
      </div>

      <div className="rounded border border-gray-200 bg-white p-4">
        {error && <div className="mb-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        {savedMessage && <div className="mb-3 rounded bg-green-50 px-3 py-2 text-sm text-green-700">{savedMessage}</div>}

        <div className="space-y-3">
          <label className="block text-sm">
            <span className="text-gray-600">Date</span>
            <input
              type="date"
              className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
            />
          </label>

          <label className="block text-sm">
            <span className="text-gray-600">{copy.moneyLabel}</span>
            <div className="mt-1">
              <Combobox
                options={moneyAccountOptions}
                value={moneyAccountId !== null ? String(moneyAccountId) : null}
                onChange={(v) => setMoneyAccountId(v ? Number(v) : null)}
                placeholder={type === 'transfer' ? 'Select the account money is leaving…' : 'Select bank, cash, or credit card…'}
              />
            </div>
          </label>

          <label className="block text-sm">
            <span className="text-gray-600">{copy.categoryLabel}</span>
            <div className="mt-1">
              <Combobox
                options={categoryAccountOptions}
                value={categoryAccountId !== null ? String(categoryAccountId) : null}
                onChange={(v) => setCategoryAccountId(v ? Number(v) : null)}
                placeholder={type === 'expense' ? 'Select an expense category…' : type === 'income' ? 'Select an income category…' : 'Select the account money is going to…'}
              />
            </div>
            {categoryAccountOptions.length === 0 && (
              <p className="mt-1 text-xs text-amber-600">
                No {type === 'expense' ? 'expense' : type === 'income' ? 'revenue' : 'eligible'} accounts found. Add one on the Chart of Accounts page first.
              </p>
            )}
            {type === 'transfer' && moneyAccountId !== null && moneyAccountId === categoryAccountId && (
              <p className="mt-1 text-xs text-amber-600">From and To can't be the same account.</p>
            )}
          </label>

          <div className="flex gap-3">
            <label className="block text-sm">
              <span className="text-gray-600">Amount</span>
              <div className="mt-1 w-40">
                <CurrencyInput valueCents={amountCents} onChange={setAmountCents} />
              </div>
            </label>
            {type !== 'transfer' && (
              <label className="block text-sm">
                <span className="text-gray-600">Tax Treatment</span>
                <select
                  className="mt-1 w-36 rounded border border-gray-300 px-2 py-1.5"
                  value={taxCode ?? ''}
                  onChange={(e) => setTaxCode((e.target.value || null) as TaxCode | null)}
                >
                  {TAX_CODE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {type !== 'transfer' && taxCode === 'Manual' && (
              <label className="block text-sm">
                <span className="text-gray-600">HST Amount</span>
                <div className="mt-1 w-32">
                  <CurrencyInput valueCents={manualHstCents} onChange={setManualHstCents} />
                </div>
              </label>
            )}
          </div>
          {type !== 'transfer' && taxCode === 'Manual' && (
            <p className="-mt-2 text-xs text-gray-400">
              Enter the actual HST from the source invoice — it's linked to this transaction immediately, no need to visit
              Manual HST Input separately.
            </p>
          )}

          <label className="block text-sm">
            <span className="text-gray-600">Description (optional)</span>
            <input
              className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={type === 'expense' ? 'e.g. Office supplies from Staples' : type === 'income' ? 'e.g. Invoice payment from client' : 'e.g. Transfer to savings'}
            />
          </label>
        </div>

        <button
          type="button"
          disabled={!canSave || busy}
          onClick={handleSave}
          className="mt-4 rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          Save {type === 'expense' ? 'Expense' : type === 'income' ? 'Sale' : 'Transfer'}
        </button>
      </div>
    </div>
  );
}
