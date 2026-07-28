import { useEffect, useState } from 'react';
import type { Contact } from '@shared/domain/types';
import { Modal } from '../../components/Modal';

export function ContactFormModal({
  open,
  onClose,
  onSaved,
  editing,
  kind,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  editing: Contact | null;
  kind: 'customer' | 'vendor';
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setName(editing?.name ?? '');
    setEmail(editing?.email ?? '');
    setPhone(editing?.phone ?? '');
    setAddress(editing?.address ?? '');
    setNotes(editing?.notes ?? '');
  }, [open, editing]);

  async function handleSave() {
    setBusy(true);
    setError(null);
    const payload = { id: editing?.id, name, email: email || null, phone: phone || null, address: address || null, notes: notes || null };
    const api = kind === 'customer' ? window.api.customers : window.api.vendors;
    const result = await api.save(payload);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    onSaved();
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? `Edit ${kind === 'customer' ? 'Customer' : 'Vendor'}` : `Add ${kind === 'customer' ? 'Customer' : 'Vendor'}`}
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || !name.trim()}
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
          <span className="text-gray-600">Name</span>
          <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">
            <span className="text-gray-600">Email</span>
            <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="block text-sm">
            <span className="text-gray-600">Phone</span>
            <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
        </div>
        <label className="block text-sm">
          <span className="text-gray-600">Address</span>
          <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5" value={address} onChange={(e) => setAddress(e.target.value)} />
        </label>
        <label className="block text-sm">
          <span className="text-gray-600">Notes</span>
          <textarea className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
      </div>
    </Modal>
  );
}
