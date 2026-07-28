import { useEffect, useState } from 'react';
import type { ClientRecord } from '@shared/domain/types';
import { Modal } from '../../components/Modal';

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function ReminderFormModal({
  open,
  onClose,
  onSaved,
  clients,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  clients: ClientRecord[];
}) {
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(today());
  const [clientId, setClientId] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setDueDate(today());
    setClientId('');
    setNotes('');
    setError(null);
  }, [open]);

  async function handleSave() {
    setBusy(true);
    setError(null);
    const result = await window.api.reminders.save({
      title,
      dueDate,
      clientId: clientId || null,
      completed: false,
      notes,
    });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    onSaved();
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Reminder"
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || !title.trim() || !dueDate}
            onClick={handleSave}
            className="rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            Save
          </button>
        </>
      }
    >
      <div className="space-y-3">
        {error && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        <label className="block text-sm">
          <span className="text-gray-600">Title</span>
          <input
            className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Call client re: missing receipts"
          />
        </label>
        <label className="block text-sm">
          <span className="text-gray-600">Due Date</span>
          <input
            type="date"
            className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          <span className="text-gray-600">Client (optional)</span>
          <select
            className="mt-1 w-full rounded border border-gray-300 bg-white px-2 py-1.5"
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
          >
            <option value="">Not linked to a client</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.clientName}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-gray-600">Notes (optional)</span>
          <textarea
            className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
      </div>
    </Modal>
  );
}
