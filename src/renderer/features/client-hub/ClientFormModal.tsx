import { useEffect, useState } from 'react';
import type { ClientRecord, HstFilingFrequency } from '@shared/domain/types';
import { Modal } from '../../components/Modal';

const HST_FREQUENCIES: HstFilingFrequency[] = ['Monthly', 'Quarterly', 'Annually', 'None'];

export function ClientFormModal({
  open,
  onClose,
  onSaved,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  editing: ClientRecord | null;
}) {
  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [companyFilePath, setCompanyFilePath] = useState<string>('');
  const [fiscalMonth, setFiscalMonth] = useState(12);
  const [fiscalDay, setFiscalDay] = useState(31);
  const [hstFrequency, setHstFrequency] = useState<HstFilingFrequency>('Quarterly');
  const [notes, setNotes] = useState('');
  const [recents, setRecents] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    window.api.company.listRecent().then((r) => r.ok && setRecents(r.data));
    setClientName(editing?.clientName ?? '');
    setPhone(editing?.phone ?? '');
    setEmail(editing?.email ?? '');
    setCompanyFilePath(editing?.companyFilePath ?? '');
    setFiscalMonth(editing?.fiscalYearEndMonth ?? 12);
    setFiscalDay(editing?.fiscalYearEndDay ?? 31);
    setHstFrequency(editing?.hstFilingFrequency ?? 'Quarterly');
    setNotes(editing?.notes ?? '');
  }, [open, editing]);

  async function handleSave() {
    setBusy(true);
    setError(null);
    const result = await window.api.clients.save({
      id: editing?.id,
      clientName,
      phone: phone || null,
      email: email || null,
      companyFilePath: companyFilePath || null,
      fiscalYearEndMonth: fiscalMonth,
      fiscalYearEndDay: fiscalDay,
      hstFilingFrequency: hstFrequency,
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
      title={editing ? 'Edit Client' : 'Add Client'}
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || !clientName.trim()}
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
          <span className="text-gray-600">Client Name</span>
          <input
            className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="Coriander Kitchen To Go"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">
            <span className="text-gray-600">Phone (optional)</span>
            <input
              className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="416-555-1234"
            />
          </label>
          <label className="block text-sm">
            <span className="text-gray-600">Email (optional)</span>
            <input
              className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="client@example.com"
            />
          </label>
        </div>
        <label className="block text-sm">
          <span className="text-gray-600">Linked Company File (optional)</span>
          <select
            className="mt-1 w-full rounded border border-gray-300 bg-white px-2 py-1.5"
            value={companyFilePath}
            onChange={(e) => setCompanyFilePath(e.target.value)}
          >
            <option value="">Not linked</option>
            {recents.map((p) => (
              <option key={p} value={p}>
                {p.split(/[\\/]/).pop()}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">
            <span className="text-gray-600">Fiscal Year-End Month</span>
            <input
              type="number"
              min={1}
              max={12}
              className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5"
              value={fiscalMonth}
              onChange={(e) => setFiscalMonth(Number(e.target.value))}
            />
          </label>
          <label className="block text-sm">
            <span className="text-gray-600">Fiscal Year-End Day</span>
            <input
              type="number"
              min={1}
              max={31}
              className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5"
              value={fiscalDay}
              onChange={(e) => setFiscalDay(Number(e.target.value))}
            />
          </label>
        </div>
        <label className="block text-sm">
          <span className="text-gray-600">GST/HST Filing Frequency</span>
          <select
            className="mt-1 w-full rounded border border-gray-300 bg-white px-2 py-1.5"
            value={hstFrequency}
            onChange={(e) => setHstFrequency(e.target.value as HstFilingFrequency)}
          >
            {HST_FREQUENCIES.map((f) => (
              <option key={f} value={f}>
                {f}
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
        <p className="text-xs text-gray-400">
          Filing deadlines are computed as general guidance from the fiscal year-end and filing frequency — always confirm exact dates
          with the CRA or the client's Notice of Assessment.
        </p>
      </div>
    </Modal>
  );
}
