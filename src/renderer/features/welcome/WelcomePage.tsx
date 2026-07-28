import { useEffect, useState } from 'react';
import { useUiStore } from '../../app/store/uiStore';
import { Logo } from '../../components/Logo';

const CONTACT_PHONE = '416-365-1800';
const CONTACT_PHONE_E164 = '14163651800';
const CONTACT_EMAIL = 'info@pjinsuretax.ca';
const CONTACT_WEBSITE = 'www.pjinsuretax.ca';

export function WelcomePage() {
  const setCompany = useUiStore((s) => s.setCompany);
  const setView = useUiStore((s) => s.setView);
  const setShowNewCompanyModal = useUiStore((s) => s.setShowNewCompanyModal);
  const [recents, setRecents] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    window.api.company.listRecent().then((r) => r.ok && setRecents(r.data));
  }, []);

  async function handleOpen(filePath?: string) {
    setBusy(true);
    setError(null);
    const result = await window.api.company.open(filePath);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    if (result.data.opened) setCompany(result.data.filePath, result.data.company.legalName);
  }

  return (
    <div className="flex h-screen w-screen flex-col items-center justify-center bg-brand-900">
      <div className="w-full max-w-lg rounded-lg bg-white p-8 shadow-2xl">
        <Logo size="lg" showTagline />
        <p className="mt-4 text-sm text-gray-500">Double-entry accounting with GIFI mapping and HST tracking for Canadian businesses.</p>

        {error && <div className="mt-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => setShowNewCompanyModal(true)}
            className="flex-1 rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            Create New Company
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleOpen()}
            className="flex-1 rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Open Company File…
          </button>
        </div>

        <button
          type="button"
          onClick={() => setView({ kind: 'clientHub' })}
          className="mt-3 w-full rounded border border-gold-300 bg-gold-50 px-4 py-2 text-sm font-medium text-gold-800 hover:bg-gold-100"
        >
          📅 Client Reminders &amp; Filing Deadlines
        </button>

        {recents.length > 0 && (
          <div className="mt-6">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-400">Recent Companies</h2>
            <ul className="mt-2 space-y-1">
              {recents.map((path) => (
                <li key={path}>
                  <button
                    type="button"
                    onClick={() => handleOpen(path)}
                    className="w-full truncate rounded px-2 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-100"
                    title={path}
                  >
                    {path.split(/[\\/]/).pop()}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center gap-6 rounded-lg bg-brand-800/60 px-6 py-3 text-sm text-brand-100">
        <a href={`tel:+1${CONTACT_PHONE_E164.slice(1)}`} className="flex items-center gap-2 hover:text-gold-300">
          📞 {CONTACT_PHONE}
        </a>
        <a href={`https://wa.me/${CONTACT_PHONE_E164}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-gold-300">
          💬 WhatsApp
        </a>
        <a href={`mailto:${CONTACT_EMAIL}`} className="flex items-center gap-2 hover:text-gold-300">
          ✉️ {CONTACT_EMAIL}
        </a>
        <a href={`https://${CONTACT_WEBSITE}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-gold-300">
          🌐 {CONTACT_WEBSITE}
        </a>
      </div>
    </div>
  );
}
