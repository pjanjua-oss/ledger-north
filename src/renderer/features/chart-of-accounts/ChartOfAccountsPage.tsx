import { useState } from 'react';
import type { Account, AccountType } from '@shared/domain/types';
import { useIpcQuery } from '../../hooks/useIpcQuery';
import { Table, type TableColumn } from '../../components/Table';
import { AccountFormModal } from './AccountFormModal';

const ACCOUNT_TYPES: (AccountType | 'All')[] = ['All', 'Asset', 'Liability', 'Equity', 'Revenue', 'Expense'];

export function ChartOfAccountsPage() {
  const [typeFilter, setTypeFilter] = useState<AccountType | 'All'>('All');
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [showForm, setShowForm] = useState(false);

  const { data: accounts, loading, error, reload } = useIpcQuery(
    () =>
      window.api.accounts.list({
        activeOnly: !showInactive,
        accountType: typeFilter === 'All' ? undefined : typeFilter,
        search: search || undefined,
      }),
    [typeFilter, search, showInactive],
  );

  const columns: TableColumn<Account>[] = [
    { key: 'code', header: 'Code', render: (a) => a.code },
    { key: 'name', header: 'Name', render: (a) => a.name },
    { key: 'type', header: 'Type', render: (a) => a.accountType },
    { key: 'subtype', header: 'Subtype', render: (a) => a.accountSubtype ?? '—' },
    {
      key: 'gifi',
      header: 'GIFI Code',
      render: (a) =>
        a.gifiCode ? (
          <span className="tabular-nums">{a.gifiCode}</span>
        ) : (
          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-700">Unmapped</span>
        ),
    },
    { key: 'status', header: 'Status', render: (a) => (a.isActive ? 'Active' : 'Inactive') },
  ];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          className="w-64 rounded border border-gray-300 px-3 py-1.5 text-sm"
          placeholder="Search accounts…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="rounded border border-gray-300 px-2 py-1.5 text-sm"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as AccountType | 'All')}
        >
          {ACCOUNT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1.5 text-sm text-gray-600">
          <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
          Show inactive
        </label>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="ml-auto rounded bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
        >
          + New Account
        </button>
      </div>

      {error && <div className="mb-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      {loading && <p className="text-sm text-gray-400">Loading…</p>}

      {accounts && (
        <Table
          columns={columns}
          rows={accounts}
          rowKey={(a) => a.id}
          onRowClick={(a) => {
            setEditing(a);
            setShowForm(true);
          }}
          emptyMessage="No accounts yet. Create one or load a starter template from Company Settings."
        />
      )}

      <AccountFormModal
        open={showForm}
        onClose={() => setShowForm(false)}
        onSaved={reload}
        account={editing}
      />
    </div>
  );
}
