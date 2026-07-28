import { useEffect, useState } from 'react';
import type { Account } from '@shared/domain/types';

/** A small stylized badge that nods at the card network's familiar colors (navy for Visa, the
 * red/orange overlapping circles for Mastercard) without reproducing either brand's actual
 * logotype/artwork — just enough to make the tab recognizable at a glance. */
function CardBrandBadge({ accountName }: { accountName: string }) {
  const name = accountName.toLowerCase();
  if (name.includes('visa')) {
    return (
      <span className="mr-1.5 inline-flex h-4 items-center rounded-sm bg-[#1a1f71] px-1 align-middle text-[9px] font-black italic tracking-tight text-white">
        VISA
      </span>
    );
  }
  if (name.includes('master')) {
    return (
      <span className="mr-1.5 inline-flex items-center align-middle" aria-hidden>
        <span className="h-3 w-3 rounded-full bg-[#eb001b]" />
        <span className="-ml-1.5 h-3 w-3 rounded-full bg-[#f79e1b] mix-blend-multiply" />
      </span>
    );
  }
  return <span className="mr-1">💳</span>;
}

/** Quick-access tabs for real bank/credit-card accounts (Chequing, Visa, Mastercard, etc.) —
 * shown above the General Ledger and Journal Entries list so an accountant can jump straight to
 * one account's activity without going through the full account combobox every time. */
export function AccountQuickTabs({
  selectedAccountId,
  onSelect,
  showAllTab = false,
}: {
  selectedAccountId: number | null;
  onSelect: (accountId: number | null) => void;
  showAllTab?: boolean;
}) {
  const [accounts, setAccounts] = useState<Account[]>([]);

  useEffect(() => {
    window.api.accounts.list({ activeOnly: true }).then((r) => {
      if (!r.ok) return;
      setAccounts(r.data.filter((a) => a.accountSubtype === 'Cash and Bank' || a.accountSubtype === 'Credit Card'));
    });
  }, []);

  if (accounts.length === 0) return null;

  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5">
      {showAllTab && (
        <button
          type="button"
          onClick={() => onSelect(null)}
          className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
            selectedAccountId === null ? 'bg-brand-600 text-white' : 'border border-gray-300 text-gray-600 hover:bg-gray-50'
          }`}
        >
          All
        </button>
      )}
      {accounts.map((a) => (
        <button
          key={a.id}
          type="button"
          onClick={() => onSelect(a.id)}
          className={`flex items-center rounded-full px-3 py-1 text-xs font-medium transition-colors ${
            selectedAccountId === a.id ? 'bg-brand-600 text-white' : 'border border-gray-300 text-gray-600 hover:bg-gray-50'
          }`}
        >
          {a.accountSubtype === 'Credit Card' ? <CardBrandBadge accountName={a.name} /> : <span className="mr-1">🏦</span>}
          {a.name}
        </button>
      ))}
    </div>
  );
}
