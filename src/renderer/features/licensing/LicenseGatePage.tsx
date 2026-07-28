import { useState } from 'react';
import { Logo } from '../../components/Logo';

const CONTACT_PHONE = '416-365-1800';
const CONTACT_EMAIL = 'info@pjinsuretax.ca';

export function LicenseGatePage({ initialError, onActivated }: { initialError?: string; onActivated: () => void }) {
  const [key, setKey] = useState('');
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [busy, setBusy] = useState(false);

  async function handleActivate() {
    if (!key.trim()) return;
    setBusy(true);
    setError(null);
    const result = await window.api.license.activate(key);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    if (result.data.licensed) onActivated();
    else setError(result.data.error ?? 'This license key is not valid.');
  }

  return (
    <div className="flex h-screen w-screen flex-col items-center justify-center bg-brand-900">
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-2xl">
        <Logo size="lg" showTagline />
        <h1 className="mt-4 text-lg font-semibold text-gray-900">Activate this install</h1>
        <p className="mt-1 text-sm text-gray-500">Enter the license key you received to unlock PJ Business Suite Canada.</p>

        {error && <div className="mt-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

        <textarea
          value={key}
          onChange={(e) => setKey(e.target.value)}
          rows={4}
          placeholder="Paste your license key here"
          className="mt-4 w-full rounded border border-gray-300 px-3 py-2 font-mono text-xs focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        />

        <button
          type="button"
          disabled={busy || !key.trim()}
          onClick={handleActivate}
          className="mt-4 w-full rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {busy ? 'Activating…' : 'Activate'}
        </button>

        <p className="mt-4 text-center text-xs text-gray-400">
          Need a license? Call {CONTACT_PHONE} or email{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-brand-600 hover:underline">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </div>
    </div>
  );
}
