import { useEffect, useState } from 'react';
import { useUiStore } from '../../app/store/uiStore';
import { Modal } from '../../components/Modal';

interface CoaTemplateOption {
  id: string;
  label: string;
  description: string;
}

/** Rendered once at the app root so it's reachable both from the Welcome screen and from
 * File > New Company… while a different company is already open. */
export function NewCompanyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const setCompany = useUiStore((s) => s.setCompany);
  const [templates, setTemplates] = useState<CoaTemplateOption[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [legalName, setLegalName] = useState('');
  const [fiscalMonth, setFiscalMonth] = useState(12);
  const [fiscalDay, setFiscalDay] = useState(31);
  const [baseCurrency, setBaseCurrency] = useState('CAD');
  const [businessNumber, setBusinessNumber] = useState('');
  const [templateId, setTemplateId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLegalName('');
    setFiscalMonth(12);
    setFiscalDay(31);
    setBaseCurrency('CAD');
    setBusinessNumber('');
    setTemplateId(null);
    setError(null);
    window.api.accounts.listTemplates().then((r) => {
      if (!r.ok) return;
      setTemplates(r.data);
      // Default to the first real template rather than "Blank" — starting a company with zero
      // expense accounts is a trap (Quick Entry has nothing to categorize into).
      setTemplateId((current) => current ?? r.data[0]?.id ?? null);
    });
  }, [open]);

  async function handleCreate() {
    setBusy(true);
    setError(null);
    const result = await window.api.company.create({
      legalName,
      fiscalYearEndMonth: fiscalMonth,
      fiscalYearEndDay: fiscalDay,
      baseCurrency,
      businessNumber: businessNumber || null,
      coaTemplateId: templateId,
    });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    if (result.data.created) {
      onClose();
      setCompany(result.data.filePath, result.data.company.legalName);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create New Company"
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || !legalName.trim()}
            onClick={handleCreate}
            className="rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            Create
          </button>
        </>
      }
    >
      <div className="space-y-3">
        {error && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        <label className="block text-sm">
          <span className="text-gray-600">Legal Name</span>
          <input
            className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5"
            value={legalName}
            onChange={(e) => setLegalName(e.target.value)}
            placeholder="Acme Consulting Inc."
          />
          <p className="mt-1 text-xs text-gray-400">A folder named after this client will be created under Documents\Ledgerly Books Clients\.</p>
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
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">
            <span className="text-gray-600">Base Currency</span>
            <input
              className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5"
              value={baseCurrency}
              onChange={(e) => setBaseCurrency(e.target.value.toUpperCase())}
              maxLength={3}
            />
          </label>
          <label className="block text-sm">
            <span className="text-gray-600">Business Number (optional)</span>
            <input
              className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5"
              value={businessNumber}
              onChange={(e) => setBusinessNumber(e.target.value)}
            />
          </label>
        </div>
        <label className="block text-sm">
          <span className="text-gray-600">Starting Chart of Accounts</span>
          <select
            className="mt-1 w-full rounded border border-gray-300 bg-white px-2 py-1.5"
            value={templateId ?? ''}
            onChange={(e) => setTemplateId(e.target.value || null)}
          >
            <option value="">Blank (no starter accounts)</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
          {templateId && (
            <p className="mt-1 text-xs text-gray-400">{templates.find((t) => t.id === templateId)?.description}</p>
          )}
        </label>
      </div>
    </Modal>
  );
}
