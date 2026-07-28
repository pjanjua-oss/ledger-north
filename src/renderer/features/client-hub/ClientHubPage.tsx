import { useEffect, useMemo, useState } from 'react';
import type { ClientRecord, ReminderRecord } from '@shared/domain/types';
import { colorForDueDate, computeAllDeadlines, type ComputedDeadline, type DeadlineColor } from '@shared/domain/reminders/computeDeadlines';
import { ClientFormModal } from './ClientFormModal';
import { ReminderFormModal } from './ReminderFormModal';
import { toTelUrl, toWhatsAppUrl } from '../../utils/phone';

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  const a = new Date(`${from}T00:00:00Z`).getTime();
  const b = new Date(`${to}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86_400_000);
}

function dueLabel(dueDate: string): string {
  const days = daysBetween(today(), dueDate);
  if (days < 0) return `${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} overdue`;
  if (days === 0) return 'Due today';
  return `Due in ${days} day${days === 1 ? '' : 's'}`;
}

const COLOR_CLASSES: Record<DeadlineColor, string> = {
  red: 'border-red-300 bg-red-50 text-red-700',
  amber: 'border-amber-300 bg-amber-50 text-amber-700',
  green: 'border-green-300 bg-green-50 text-green-700',
};

const DOT_CLASSES: Record<DeadlineColor, string> = {
  red: 'bg-red-500',
  amber: 'bg-amber-500',
  green: 'bg-green-500',
};

function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

interface DeadlineRow extends ComputedDeadline {
  clientName: string;
  clientId: string;
}

export function ClientHubPage() {
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [reminders, setReminders] = useState<ReminderRecord[]>([]);
  const [showClientModal, setShowClientModal] = useState(false);
  const [showReminderModal, setShowReminderModal] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientRecord | null>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setLoading(true);
    const [clientsResult, remindersResult] = await Promise.all([window.api.clients.list(), window.api.reminders.list()]);
    if (clientsResult.ok) setClients(clientsResult.data);
    if (remindersResult.ok) setReminders(remindersResult.data);
    setLoading(false);
  }

  useEffect(() => {
    refresh();
  }, []);

  const deadlineRows: DeadlineRow[] = useMemo(() => {
    const ref = today();
    const rows = clients.flatMap((client) =>
      computeAllDeadlines(
        { fiscalYearEndMonth: client.fiscalYearEndMonth, fiscalYearEndDay: client.fiscalYearEndDay, hstFilingFrequency: client.hstFilingFrequency },
        ref
      ).map((d) => ({ ...d, clientName: client.clientName, clientId: client.id }))
    );
    return rows.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [clients]);

  const clientNameById = useMemo(() => new Map(clients.map((c) => [c.id, c.clientName])), [clients]);

  const activeReminders = reminders.filter((r) => !r.completed).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const completedReminders = reminders.filter((r) => r.completed);

  async function toggleReminder(reminder: ReminderRecord) {
    await window.api.reminders.save({ ...reminder, completed: !reminder.completed });
    refresh();
  }

  async function removeReminder(id: string) {
    await window.api.reminders.delete(id);
    refresh();
  }

  async function removeClient(id: string) {
    if (!window.confirm('Remove this client from the reminders list? This does not touch their company file.')) return;
    await window.api.clients.delete(id);
    refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-brand-900">Client Reminders &amp; Deadlines</h1>
        <p className="mt-1 text-sm text-gray-500">
          Tax filing, GST/HST filing, and fiscal year-end reminders across all your clients, plus any custom reminders you add. Deadlines
          shown here are general planning estimates — always confirm exact dates with the CRA or each client's Notice of Assessment.
        </p>
      </div>

      <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-900">Upcoming Deadlines</h2>
          <div className="flex items-center gap-3 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-red-500" /> Due soon / overdue
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-amber-500" /> Within a month
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-green-500" /> On track
            </span>
          </div>
        </div>
        {loading ? (
          <p className="text-sm text-gray-400">Loading…</p>
        ) : deadlineRows.length === 0 ? (
          <p className="text-sm text-gray-400">Add a client below to see their computed filing deadlines here.</p>
        ) : (
          <div className="space-y-1.5">
            {deadlineRows.map((row, i) => (
              <div
                key={`${row.clientId}-${row.category}-${i}`}
                className={`flex items-center justify-between rounded border px-3 py-2 text-sm ${COLOR_CLASSES[row.color]}`}
              >
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 flex-shrink-0 rounded-full ${DOT_CLASSES[row.color]}`} />
                  <span className="font-medium">{row.clientName}</span>
                  <span className="text-gray-500">—</span>
                  <span>{row.label}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span>{formatDate(row.dueDate)}</span>
                  <span className="text-xs font-semibold">{dueLabel(row.dueDate)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-900">Clients</h2>
          <button
            type="button"
            onClick={() => {
              setEditingClient(null);
              setShowClientModal(true);
            }}
            className="rounded bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
          >
            + Add Client
          </button>
        </div>
        {clients.length === 0 ? (
          <p className="text-sm text-gray-400">No clients yet. Add your first client to start tracking their deadlines.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-400">
                <th className="pb-2">Client</th>
                <th className="pb-2">Contact</th>
                <th className="pb-2">Fiscal Year-End</th>
                <th className="pb-2">HST Frequency</th>
                <th className="pb-2">Linked Company</th>
                <th className="pb-2" />
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id} className="border-b border-gray-100">
                  <td className="py-2 font-medium text-gray-800">{c.clientName}</td>
                  <td className="py-2 text-gray-600">
                    <div className="flex items-center gap-2">
                      {c.phone && (
                        <>
                          <a href={toTelUrl(c.phone)} className="hover:underline" title={c.phone}>
                            📞
                          </a>
                          <a href={toWhatsAppUrl(c.phone, `Hi ${c.clientName}, `)} target="_blank" rel="noreferrer" className="hover:underline" title="WhatsApp">
                            💬
                          </a>
                        </>
                      )}
                      {c.email && (
                        <a href={`mailto:${c.email}`} className="hover:underline" title={c.email}>
                          ✉️
                        </a>
                      )}
                      {!c.phone && !c.email && '—'}
                    </div>
                  </td>
                  <td className="py-2 text-gray-600">
                    {c.fiscalYearEndMonth}/{c.fiscalYearEndDay}
                  </td>
                  <td className="py-2 text-gray-600">{c.hstFilingFrequency}</td>
                  <td className="py-2 truncate text-gray-500">{c.companyFilePath ? c.companyFilePath.split(/[\\/]/).pop() : '—'}</td>
                  <td className="py-2 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingClient(c);
                        setShowClientModal(true);
                      }}
                      className="mr-2 text-xs font-medium text-brand-600 hover:underline"
                    >
                      Edit
                    </button>
                    <button type="button" onClick={() => removeClient(c.id)} className="text-xs font-medium text-red-500 hover:underline">
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-900">Custom Reminders</h2>
          <button
            type="button"
            onClick={() => setShowReminderModal(true)}
            className="rounded bg-gold-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-gold-600"
          >
            + Add Reminder
          </button>
        </div>
        {activeReminders.length === 0 && completedReminders.length === 0 ? (
          <p className="text-sm text-gray-400">No custom reminders yet. Use this for anything not covered by the automatic deadlines above.</p>
        ) : (
          <div className="space-y-1.5">
            {activeReminders.map((r) => (
              <div key={r.id} className={`flex items-center justify-between rounded border px-3 py-2 text-sm ${COLOR_CLASSES[colorForDueDate(r.dueDate, today())]}`}>
                <label className="flex flex-1 items-center gap-2">
                  <input type="checkbox" checked={r.completed} onChange={() => toggleReminder(r)} className="h-4 w-4" />
                  <span className={`h-2 w-2 flex-shrink-0 rounded-full ${DOT_CLASSES[colorForDueDate(r.dueDate, today())]}`} />
                  <span className="font-medium">{r.title}</span>
                  {r.clientId && clientNameById.get(r.clientId) && <span className="text-xs text-gray-500">({clientNameById.get(r.clientId)})</span>}
                </label>
                <div className="flex items-center gap-3">
                  <span>{formatDate(r.dueDate)}</span>
                  <span className="text-xs font-semibold">{dueLabel(r.dueDate)}</span>
                  <button type="button" onClick={() => removeReminder(r.id)} className="text-xs text-gray-400 hover:text-red-500">
                    Delete
                  </button>
                </div>
              </div>
            ))}
            {completedReminders.length > 0 && (
              <div className="pt-2">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">Completed</p>
                {completedReminders.map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-400">
                    <label className="flex flex-1 items-center gap-2">
                      <input type="checkbox" checked={r.completed} onChange={() => toggleReminder(r)} className="h-4 w-4" />
                      <span className="line-through">{r.title}</span>
                    </label>
                    <button type="button" onClick={() => removeReminder(r.id)} className="text-xs text-gray-400 hover:text-red-500">
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      <ClientFormModal open={showClientModal} onClose={() => setShowClientModal(false)} onSaved={refresh} editing={editingClient} />
      <ReminderFormModal open={showReminderModal} onClose={() => setShowReminderModal(false)} onSaved={refresh} clients={clients} />
    </div>
  );
}
