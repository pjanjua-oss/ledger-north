import { useState } from 'react';
import type { AccountType } from '@shared/domain/types';
import { parseIif, type ParseIifResult } from '@shared/domain/importing/parseIif';
import { Money } from '../../components/Money';

const CODE_RANGE_START: Record<AccountType, number> = {
  Asset: 1000,
  Liability: 2000,
  Equity: 3000,
  Revenue: 4000,
  Expense: 5000,
};

interface ImportSummary {
  accountsCreated: number;
  transactionsImported: number;
  transactionsSkipped: number;
  errors: string[];
}

export function QuickBooksImportPage() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParseIifResult | null>(null);
  const [existingNames, setExistingNames] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handlePickFile() {
    setError(null);
    setSummary(null);
    const fileResult = await window.api.qbImport.readIifFile();
    if (!fileResult.ok) return setError(fileResult.error);
    if (!fileResult.data.loaded) return;

    const existingResult = await window.api.accounts.list({});
    if (!existingResult.ok) return setError(existingResult.error);

    setFileName(fileResult.data.fileName);
    setExistingNames(new Set(existingResult.data.map((a) => a.name.toLowerCase())));
    setParsed(parseIif(fileResult.data.content));
  }

  async function handleImport() {
    if (!parsed) return;
    setBusy(true);
    setError(null);
    setSummary(null);

    const existingResult = await window.api.accounts.list({});
    if (!existingResult.ok) {
      setBusy(false);
      return setError(existingResult.error);
    }
    const accountIdByName = new Map(existingResult.data.map((a) => [a.name.toLowerCase(), a.id]));
    const existingCodes = new Set(existingResult.data.map((a) => a.code));
    const nextCodeByType: Record<AccountType, number> = { ...CODE_RANGE_START };
    function nextFreeCode(accountType: AccountType): string {
      let n = nextCodeByType[accountType];
      while (existingCodes.has(String(n))) n++;
      existingCodes.add(String(n));
      nextCodeByType[accountType] = n + 1;
      return String(n);
    }

    let accountsCreated = 0;
    const errors: string[] = [];

    for (const account of parsed.accounts) {
      const key = account.name.toLowerCase();
      if (accountIdByName.has(key)) continue;
      setProgress(`Creating account "${account.name}"…`);
      const result = await window.api.accounts.create({
        code: nextFreeCode(account.accountType),
        name: account.name,
        accountType: account.accountType,
        accountSubtype: account.accountSubtype,
        description: account.description,
      });
      if (result.ok) {
        accountIdByName.set(key, result.data.id);
        accountsCreated++;
      } else {
        errors.push(`Account "${account.name}": ${result.error}`);
      }
    }

    let transactionsImported = 0;
    let transactionsSkipped = 0;

    for (const txn of parsed.transactions) {
      if (!txn.balanced || txn.lines.length < 2) {
        transactionsSkipped++;
        continue;
      }
      const unresolvedLine = txn.lines.find((l) => !accountIdByName.has(l.accountName.toLowerCase()));
      if (unresolvedLine) {
        transactionsSkipped++;
        errors.push(`Skipped a ${txn.date} transaction — account "${unresolvedLine.accountName}" was not found.`);
        continue;
      }
      setProgress(`Importing transaction dated ${txn.date}…`);
      const lines = txn.lines.map((l) => ({
        accountId: accountIdByName.get(l.accountName.toLowerCase())!,
        debitCents: l.debitCents,
        creditCents: l.creditCents,
        description: l.memo,
      }));
      const createResult = await window.api.journal.create({ entryDate: txn.date, memo: txn.memo, reference: txn.docNumber, lines });
      if (!createResult.ok) {
        transactionsSkipped++;
        errors.push(`Skipped a ${txn.date} transaction — ${createResult.error}`);
        continue;
      }
      const postResult = await window.api.journal.post(createResult.data.id);
      if (!postResult.ok) {
        transactionsSkipped++;
        errors.push(`Imported but could not post a ${txn.date} transaction — ${postResult.error}`);
        continue;
      }
      transactionsImported++;
    }

    setBusy(false);
    setProgress(null);
    setSummary({ accountsCreated, transactionsImported, transactionsSkipped, errors });
    setParsed(null);
  }

  const unbalancedCount = parsed?.transactions.filter((t) => !t.balanced || t.lines.length < 2).length ?? 0;

  return (
    <div className="max-w-3xl space-y-4">
      <div className="rounded border border-gold-200 bg-gold-50 px-3 py-2 text-sm text-gold-800">
        Import a client's Chart of Accounts and transaction history from a QuickBooks Desktop <strong>.IIF export</strong>. Accounts are
        matched by name (existing accounts are left untouched); missing ones are created automatically. Only balanced transactions are
        imported — anything that doesn't balance is skipped and listed below so nothing bad gets posted.
      </div>

      <div className="rounded border border-gray-200 bg-white p-4">
        <button type="button" onClick={handlePickFile} disabled={busy} className="rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">
          Choose QuickBooks IIF File…
        </button>
        {fileName && <span className="ml-3 text-sm text-gray-500">{fileName}</span>}
      </div>

      {error && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      {progress && <p className="text-sm text-gray-400">{progress}</p>}

      {parsed && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded border border-gray-200 bg-white p-4">
              <div className="text-xs uppercase tracking-wide text-gray-400">Accounts Found</div>
              <div className="mt-1 text-xl font-semibold text-gray-900">{parsed.accounts.length}</div>
            </div>
            <div className="rounded border border-gray-200 bg-white p-4">
              <div className="text-xs uppercase tracking-wide text-gray-400">Transactions Found</div>
              <div className="mt-1 text-xl font-semibold text-gray-900">{parsed.transactions.length}</div>
            </div>
            <div className="rounded border border-gray-200 bg-white p-4">
              <div className="text-xs uppercase tracking-wide text-gray-400">Will Be Skipped</div>
              <div className={`mt-1 text-xl font-semibold ${unbalancedCount > 0 ? 'text-amber-600' : 'text-gray-900'}`}>{unbalancedCount}</div>
            </div>
          </div>

          <div className="rounded border border-gray-200 bg-white">
            <h3 className="border-b border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700">Accounts</h3>
            <table className="w-full border-collapse text-sm">
              <tbody>
                {parsed.accounts.map((a) => (
                  <tr key={a.name} className="border-b border-gray-100 last:border-0">
                    <td className="px-3 py-1.5">{a.name}</td>
                    <td className="px-3 py-1.5 text-gray-500">
                      {a.accountType} · {a.accountSubtype}
                    </td>
                    <td className="px-3 py-1.5 text-right text-xs">
                      {existingNames.has(a.name.toLowerCase()) ? (
                        <span className="text-gray-400">already exists — will skip</span>
                      ) : (
                        <span className="text-green-600">will create</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded border border-gray-200 bg-white">
            <h3 className="border-b border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700">Transactions (first 20)</h3>
            <table className="w-full border-collapse text-sm">
              <tbody>
                {parsed.transactions.slice(0, 20).map((t, i) => (
                  <tr key={i} className="border-b border-gray-100 last:border-0">
                    <td className="px-3 py-1.5 tabular-nums">{t.date}</td>
                    <td className="px-3 py-1.5">{t.memo ?? '—'}</td>
                    <td className="px-3 py-1.5 text-right">
                      <Money cents={t.lines.reduce((s, l) => s + l.debitCents, 0)} />
                    </td>
                    <td className="px-3 py-1.5 text-right text-xs">{t.balanced ? '' : <span className="text-amber-600">unbalanced — will skip</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {parsed.transactions.length > 20 && <p className="px-3 py-2 text-xs text-gray-400">+{parsed.transactions.length - 20} more not shown.</p>}
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleImport}
            className="rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {busy ? 'Importing…' : 'Import Into This Company'}
          </button>
        </div>
      )}

      {summary && (
        <div className="rounded border border-green-200 bg-green-50 p-4">
          <h3 className="text-sm font-semibold text-green-800">Import Complete</h3>
          <p className="mt-1 text-sm text-green-700">
            Created {summary.accountsCreated} account{summary.accountsCreated === 1 ? '' : 's'}, imported {summary.transactionsImported}{' '}
            transaction{summary.transactionsImported === 1 ? '' : 's'}
            {summary.transactionsSkipped > 0 ? `, skipped ${summary.transactionsSkipped}` : ''}.
          </p>
          {summary.errors.length > 0 && (
            <ul className="mt-2 space-y-1 text-xs text-amber-700">
              {summary.errors.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
