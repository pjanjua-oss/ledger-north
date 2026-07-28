import { useState } from 'react';
import type { JournalEntry, JournalEntryStatus } from '@shared/domain/types';
import { useIpcQuery } from '../../hooks/useIpcQuery';
import { Table, type TableColumn } from '../../components/Table';
import { Money } from '../../components/Money';
import { AccountQuickTabs } from '../../components/AccountQuickTabs';
import { useUiStore } from '../../app/store/uiStore';

const STATUSES: (JournalEntryStatus | 'All')[] = ['All', 'draft', 'posted', 'void'];

export function JournalEntryListPage() {
  const setView = useUiStore((s) => s.setView);
  const [status, setStatus] = useState<JournalEntryStatus | 'All'>('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [accountId, setAccountId] = useState<number | null>(null);

  const { data: entries, loading, error } = useIpcQuery(
    () =>
      window.api.journal.list({
        status: status === 'All' ? undefined : status,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        accountId: accountId ?? undefined,
      }),
    [status, dateFrom, dateTo, accountId],
  );

  const columns: TableColumn<JournalEntry>[] = [
    { key: 'date', header: 'Date', render: (e) => e.entryDate },
    { key: 'memo', header: 'Memo', render: (e) => e.memo ?? '—' },
    { key: 'reference', header: 'Reference', render: (e) => e.reference ?? '—' },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      render: (e) => <Money cents={e.lines.reduce((sum, l) => sum + l.debitCents, 0)} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (e) => {
        const style =
          e.status === 'posted' ? 'bg-green-100 text-green-700' : e.status === 'void' ? 'bg-gray-200 text-gray-600' : 'bg-amber-100 text-amber-700';
        return <span className={`rounded px-1.5 py-0.5 text-xs ${style}`}>{e.status}</span>;
      },
    },
  ];

  return (
    <div>
      <AccountQuickTabs selectedAccountId={accountId} onSelect={setAccountId} showAllTab />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select className="rounded border border-gray-300 px-2 py-1.5 text-sm" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s === 'All' ? 'All statuses' : s}
            </option>
          ))}
        </select>
        <input type="date" className="rounded border border-gray-300 px-2 py-1.5 text-sm" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        <span className="text-sm text-gray-400">to</span>
        <input type="date" className="rounded border border-gray-300 px-2 py-1.5 text-sm" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        <button
          type="button"
          onClick={() => setView({ kind: 'quickEntry', type: 'transfer' })}
          className="ml-auto rounded border border-brand-300 px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50"
        >
          + Quick Entry (simple 2-line)
        </button>
        <button
          type="button"
          onClick={() => setView({ kind: 'journalForm', id: 'new' })}
          className="rounded bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
        >
          + New Journal Entry
        </button>
      </div>

      {error && <div className="mb-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      {loading && <p className="text-sm text-gray-400">Loading…</p>}

      {entries && (
        <Table
          columns={columns}
          rows={entries}
          rowKey={(e) => e.id}
          onRowClick={(e) => setView({ kind: 'journalForm', id: e.id })}
          emptyMessage="No journal entries yet."
        />
      )}
    </div>
  );
}
