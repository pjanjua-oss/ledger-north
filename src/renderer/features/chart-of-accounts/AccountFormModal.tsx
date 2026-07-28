import { useEffect, useState } from 'react';
import type { Account, AccountType } from '@shared/domain/types';
import { Modal } from '../../components/Modal';
import { Combobox } from '../../components/Combobox';

const ACCOUNT_TYPES: AccountType[] = ['Asset', 'Liability', 'Equity', 'Revenue', 'Expense'];

interface GifiOption {
  code: string;
  description: string;
}

interface AccountFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  account?: Account | null;
}

export function AccountFormModal({ open, onClose, onSaved, account }: AccountFormModalProps) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('Asset');
  const [accountSubtype, setAccountSubtype] = useState('');
  const [gifiCode, setGifiCode] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [gifiOptions, setGifiOptions] = useState<GifiOption[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCode(account?.code ?? '');
    setName(account?.name ?? '');
    setAccountType(account?.accountType ?? 'Asset');
    setAccountSubtype(account?.accountSubtype ?? '');
    setGifiCode(account?.gifiCode ?? null);
    setDescription(account?.description ?? '');
    setError(null);
    window.api.gifi.list().then((r) => r.ok && setGifiOptions(r.data));
  }, [open, account]);

  async function handleSave() {
    setBusy(true);
    setError(null);
    const result = account
      ? await window.api.accounts.update({
          id: account.id,
          patch: { name, accountSubtype: accountSubtype || null, gifiCode, description: description || null },
        })
      : await window.api.accounts.create({
          code,
          name,
          accountType,
          accountSubtype: accountSubtype || null,
          gifiCode,
          description: description || null,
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
      title={account ? `Edit Account ${account.code}` : 'New Account'}
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || !code.trim() || !name.trim()}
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
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">
            <span className="text-gray-600">Account Code</span>
            <input
              className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5 disabled:bg-gray-100"
              value={code}
              disabled={!!account}
              onChange={(e) => setCode(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            <span className="text-gray-600">Account Type</span>
            <select
              className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5 disabled:bg-gray-100"
              value={accountType}
              disabled={!!account}
              onChange={(e) => setAccountType(e.target.value as AccountType)}
            >
              {ACCOUNT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block text-sm">
          <span className="text-gray-600">Account Name</span>
          <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="block text-sm">
          <span className="text-gray-600">Subtype (optional)</span>
          <input
            className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5"
            value={accountSubtype}
            onChange={(e) => setAccountSubtype(e.target.value)}
            placeholder="e.g. Current Asset"
          />
        </label>
        <label className="block text-sm">
          <span className="text-gray-600">GIFI Code</span>
          <div className="mt-1">
            <Combobox
              options={gifiOptions.map((g) => ({ value: g.code, label: g.description }))}
              value={gifiCode}
              onChange={setGifiCode}
              placeholder="Search GIFI codes…"
            />
          </div>
          {!gifiCode && <p className="mt-1 text-xs text-amber-600">No GIFI mapping — this account will be flagged on the GIFI Export report.</p>}
        </label>
        <label className="block text-sm">
          <span className="text-gray-600">Description (optional)</span>
          <textarea
            className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
      </div>
    </Modal>
  );
}
