import { useEffect, useMemo, useState } from 'react';
import type { Account, CategoryRule, TaxCode } from '@shared/domain/types';
import { suggestCategory } from '@shared/domain/categorization/matchCategory';
import { Combobox } from '../../components/Combobox';
import { CurrencyInput } from '../../components/CurrencyInput';
import { Money } from '../../components/Money';
import { AccountQuickTabs } from '../../components/AccountQuickTabs';
import { ColumnMappingModal } from './ColumnMappingModal';
import { parseWithMapping, splitIntoTable, type ColumnRole, type DateFormat, type ParsedTransaction, type RawTable } from './parseTransactions';

const LAST_ACCOUNT_STORAGE_KEY = 'bankImport.lastAccountId';

/** A bank/credit-card account's own subtype tells us which statement convention it uses, so
 * picking the account also "maps" the statement type for it — no separate toggle to remember,
 * the same way QuickBooks ties a bank feed to a fixed account type. */
function statementTypeForAccount(account: Account | undefined): StatementType | null {
  if (!account) return null;
  if (account.accountSubtype === 'Credit Card') return 'creditCard';
  if (account.accountSubtype === 'Cash and Bank') return 'bank';
  return null;
}

type StatementType = 'bank' | 'creditCard';

interface ImportRow extends ParsedTransaction {
  categoryAccountId: number | null;
  taxCode: TaxCode | null;
  manualHstCents: number;
  include: boolean;
}

const TAX_CODE_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: '—' },
  { value: 'HST', label: 'HST 13%' },
  { value: 'NonHST', label: 'No HST' },
  { value: 'Manual', label: 'Manual HST' },
];

/** Bank statements show money-out as negative. Credit card statements are typically the
 * opposite: a purchase/charge (an expense) posts as a POSITIVE number, and a payment or credit
 * posts as negative. This resolves the row's real direction from the raw parsed sign plus which
 * kind of statement it came from — the double-entry mechanics (which side gets debited/credited)
 * don't change, only which direction "this row" means. */
function isExpenseRow(row: ParsedTransaction, statementType: StatementType): boolean {
  return statementType === 'creditCard' ? row.amountCents > 0 : row.amountCents < 0;
}

export function BankImportPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [rules, setRules] = useState<CategoryRule[]>([]);
  const [statementType, setStatementType] = useState<StatementType>('bank');
  const [moneyAccountId, setMoneyAccountId] = useState<number | null>(null);
  const [rawText, setRawText] = useState('');
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [skippedCount, setSkippedCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [table, setTable] = useState<RawTable | null>(null);
  const [showMappingModal, setShowMappingModal] = useState(false);

  useEffect(() => {
    window.api.accounts.list({ activeOnly: true }).then((r) => {
      if (!r.ok) return;
      setAccounts(r.data);
      // Remember whichever bank/credit-card account was used last time, and infer its statement
      // type from the account itself rather than making the user re-pick both every visit.
      const lastId = Number(localStorage.getItem(LAST_ACCOUNT_STORAGE_KEY));
      const lastAccount = lastId ? r.data.find((a) => a.id === lastId) : undefined;
      const inferredType = statementTypeForAccount(lastAccount);
      if (lastAccount && inferredType) {
        setMoneyAccountId(lastAccount.id);
        setStatementType(inferredType);
      }
    });
    window.api.categoryRules.list().then((r) => r.ok && setRules(r.data));
  }, []);

  function selectMoneyAccount(accountId: number | null) {
    setMoneyAccountId(accountId);
    if (accountId === null) return;
    localStorage.setItem(LAST_ACCOUNT_STORAGE_KEY, String(accountId));
    const inferredType = statementTypeForAccount(accounts.find((a) => a.id === accountId));
    if (inferredType) setStatementType(inferredType);
  }

  const moneyAccountOptions = useMemo(
    () =>
      accounts
        .filter((a) => a.accountType === 'Asset' || a.accountType === 'Liability')
        .map((a) => ({ value: String(a.id), label: a.name, sublabel: a.accountType })),
    [accounts],
  );

  function categoryOptionsFor(isExpense: boolean) {
    const type = isExpense ? 'Expense' : 'Revenue';
    return accounts.filter((a) => a.accountType === type).map((a) => ({ value: String(a.id), label: a.name }));
  }

  function enrichRows(parsed: ParsedTransaction[]): ImportRow[] {
    const accountsById = new Map(accounts.map((a) => [a.id, a]));
    return parsed.map((row) => {
      const suggestion = suggestCategory(row.description, rules);
      const suggestedAccount = suggestion ? accountsById.get(suggestion.accountId) : undefined;
      // A rule's account only applies if its type actually matches the row's direction —
      // otherwise a mismatched rule could silently post an entry backwards, so we drop the
      // suggestion instead of trusting it blindly.
      const expectedType = isExpenseRow(row, statementType) ? 'Expense' : 'Revenue';
      const categoryMatches = suggestedAccount?.accountType === expectedType;
      return {
        ...row,
        categoryAccountId: categoryMatches ? suggestion!.accountId : null,
        taxCode: categoryMatches ? suggestion!.taxCode : null,
        manualHstCents: 0,
        include: true,
      };
    });
  }

  function openMapping(text: string) {
    setError(null);
    setResultMessage(null);
    const t = splitIntoTable(text);
    if (t.allRows.length === 0) {
      setError('Paste some transactions first.');
      return;
    }
    setTable(t);
    setShowMappingModal(true);
  }

  function handleParse() {
    openMapping(rawText);
  }

  async function handleLoadFile() {
    setError(null);
    const result = await window.api.bankImport.readCsvFile();
    if (!result.ok) return setError(`Could not read the file: ${result.error}`);
    if (!result.data.loaded) return;
    setRawText(result.data.content);
    openMapping(result.data.content);
  }

  function applyMapping(mapRoles: ColumnRole[], hasHeader: boolean, dateFormat: DateFormat) {
    if (!table) return;
    const { rows: parsed, skipped } = parseWithMapping(table, mapRoles, hasHeader, dateFormat);
    if (parsed.length === 0) {
      setError('No transactions could be parsed with this column mapping — double check the Date and Amount/Debit/Credit assignments.');
      setRows([]);
      setSkippedCount(skipped);
      return;
    }
    setRows(enrichRows(parsed));
    setSkippedCount(skipped);
    setShowMappingModal(false);
  }

  function updateRow(key: string, patch: Partial<ImportRow>) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  const includedRows = rows.filter((r) => r.include);
  const readyRows = includedRows.filter((r) => r.categoryAccountId !== null);
  const canImport = moneyAccountId !== null && readyRows.length > 0 && !busy;

  async function handleImport() {
    if (moneyAccountId === null) return;
    setBusy(true);
    setError(null);
    setResultMessage(null);

    let succeeded = 0;
    let failed = 0;

    for (const row of readyRows) {
      const magnitudeCents = Math.abs(row.amountCents);
      const manualHst = row.taxCode === 'Manual' ? row.manualHstCents : null;
      const lines = isExpenseRow(row, statementType)
        ? [
            { accountId: row.categoryAccountId as number, debitCents: magnitudeCents, creditCents: 0, description: row.description, taxCode: row.taxCode, manualHstCents: manualHst },
            { accountId: moneyAccountId, debitCents: 0, creditCents: magnitudeCents, description: row.description },
          ]
        : [
            { accountId: moneyAccountId, debitCents: magnitudeCents, creditCents: 0, description: row.description },
            { accountId: row.categoryAccountId as number, debitCents: 0, creditCents: magnitudeCents, description: row.description, taxCode: row.taxCode, manualHstCents: manualHst },
          ];

      const createResult = await window.api.journal.create({ entryDate: row.date, memo: row.description, reference: null, lines });
      if (!createResult.ok) {
        failed++;
        continue;
      }
      const postResult = await window.api.journal.post(createResult.data.id);
      if (!postResult.ok) {
        failed++;
        continue;
      }
      succeeded++;
    }

    setBusy(false);
    setResultMessage(`Imported ${succeeded} transaction${succeeded === 1 ? '' : 's'}.${failed > 0 ? ` ${failed} failed.` : ''}`);
    setRows((prev) => prev.filter((r) => !readyRows.includes(r)));
  }

  return (
    <div className="max-w-5xl">
      <AccountQuickTabs selectedAccountId={moneyAccountId} onSelect={selectMoneyAccount} />

      <div className="mb-4 rounded border border-gray-200 bg-white p-4">
        <div className="flex flex-wrap items-end gap-4">
          <label className="block text-sm">
            <span className="text-gray-600">Statement Type</span>
            <div className="mt-1 flex gap-2">
              <button
                type="button"
                onClick={() => setStatementType('bank')}
                className={`rounded px-3 py-1.5 text-sm font-medium ${statementType === 'bank' ? 'bg-brand-600 text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-50'}`}
              >
                Bank Account
              </button>
              <button
                type="button"
                onClick={() => setStatementType('creditCard')}
                className={`rounded px-3 py-1.5 text-sm font-medium ${statementType === 'creditCard' ? 'bg-brand-600 text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-50'}`}
              >
                Credit Card
              </button>
            </div>
          </label>
          <label className="block text-sm">
            <span className="text-gray-600">{statementType === 'creditCard' ? 'Credit Card Account' : 'Bank Account'}</span>
            <div className="mt-1 w-72">
              <Combobox options={moneyAccountOptions} value={moneyAccountId !== null ? String(moneyAccountId) : null} onChange={(v) => selectMoneyAccount(v ? Number(v) : null)} placeholder="Select account…" />
            </div>
          </label>
        </div>
        {statementType === 'creditCard' && (
          <p className="mt-2 text-xs text-gray-500">
            Credit card convention: a positive amount is treated as a purchase/charge (expense), negative as a payment or
            credit. If your statement does it the other way around, switch back to "Bank Account".
          </p>
        )}

        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-sm text-gray-600">Paste transactions (from Excel, your bank's website, or a CSV) — one per line</span>
            <button type="button" onClick={handleLoadFile} className="text-sm text-brand-600 hover:underline">
              Load CSV File…
            </button>
          </div>
          <textarea
            className="w-full rounded border border-gray-300 px-2 py-1.5 font-mono text-xs"
            rows={6}
            placeholder={'2026-01-05, TORONTO HYDRO, -120.50\n2026-01-06, CLIENT PAYMENT, 500.00'}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
          />
          <p className="mt-1 text-xs text-gray-400">
            Accepts: date, description, amount — or date, description, debit, credit. You'll get a chance to map columns next.
          </p>
        </div>

        <button
          type="button"
          disabled={!rawText.trim()}
          onClick={handleParse}
          className="mt-3 rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          Map Columns…
        </button>
      </div>

      {error && <div className="mb-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      {resultMessage && <div className="mb-3 rounded bg-green-50 px-3 py-2 text-sm text-green-700">{resultMessage}</div>}

      {rows.length > 0 && (
        <>
          <div className="mb-2 flex items-center justify-between">
            {skippedCount > 0 ? (
              <p className="text-sm text-amber-600">{skippedCount} row(s) could not be parsed and were skipped.</p>
            ) : (
              <span />
            )}
            <button type="button" onClick={() => setShowMappingModal(true)} className="text-sm text-brand-600 hover:underline">
              ← Edit column mapping
            </button>
          </div>
          <div className="overflow-x-auto rounded border border-gray-200 bg-white">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="border-b border-gray-200 px-2 py-2 text-left font-medium text-gray-600">Include</th>
                  <th className="border-b border-gray-200 px-2 py-2 text-left font-medium text-gray-600">Date</th>
                  <th className="border-b border-gray-200 px-2 py-2 text-left font-medium text-gray-600">Description</th>
                  <th className="border-b border-gray-200 px-2 py-2 text-right font-medium text-gray-600">Amount</th>
                  <th className="border-b border-gray-200 px-2 py-2 text-left font-medium text-gray-600">Direction</th>
                  <th className="border-b border-gray-200 px-2 py-2 text-left font-medium text-gray-600">Category</th>
                  <th className="border-b border-gray-200 px-2 py-2 text-left font-medium text-gray-600">Tax</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const isExpense = isExpenseRow(row, statementType);
                  return (
                    <tr key={row.key} className="border-b border-gray-100 last:border-0">
                      <td className="px-2 py-1.5">
                        <input type="checkbox" checked={row.include} onChange={(e) => updateRow(row.key, { include: e.target.checked })} />
                      </td>
                      <td className="px-2 py-1.5 tabular-nums">{row.date}</td>
                      <td className="px-2 py-1.5">{row.description}</td>
                      <td className="px-2 py-1.5 text-right">
                        <Money cents={row.amountCents} />
                      </td>
                      <td className="px-2 py-1.5">
                        <span className={`rounded px-1.5 py-0.5 text-xs ${isExpense ? 'bg-gold-100 text-gold-800' : 'bg-brand-100 text-brand-800'}`}>
                          {isExpense ? 'Expense' : 'Income'}
                        </span>
                      </td>
                      <td className="w-56 px-2 py-1.5">
                        <Combobox
                          options={categoryOptionsFor(isExpense)}
                          value={row.categoryAccountId !== null ? String(row.categoryAccountId) : null}
                          onChange={(v) => updateRow(row.key, { categoryAccountId: v ? Number(v) : null })}
                          placeholder="Uncategorized"
                        />
                      </td>
                      <td className="w-40 px-2 py-1.5">
                        <select
                          className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
                          value={row.taxCode ?? ''}
                          onChange={(e) => updateRow(row.key, { taxCode: (e.target.value || null) as TaxCode | null })}
                        >
                          {TAX_CODE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        {row.taxCode === 'Manual' && (
                          <div className="mt-1">
                            <CurrencyInput valueCents={row.manualHstCents} onChange={(cents) => updateRow(row.key, { manualHstCents: cents })} placeholder="HST $" />
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button type="button" disabled={!canImport} onClick={handleImport} className="rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">
              Import {readyRows.length} Transaction{readyRows.length === 1 ? '' : 's'}
            </button>
            {includedRows.length > readyRows.length && (
              <span className="text-sm text-amber-600">{includedRows.length - readyRows.length} row(s) need a category before they can be imported.</span>
            )}
            {moneyAccountId === null && <span className="text-sm text-amber-600">Select an account above first.</span>}
          </div>
        </>
      )}

      <ColumnMappingModal open={showMappingModal} onClose={() => setShowMappingModal(false)} table={table} onContinue={applyMapping} />
    </div>
  );
}
