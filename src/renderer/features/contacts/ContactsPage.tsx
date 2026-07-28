import { useEffect, useState } from 'react';
import type { Contact } from '@shared/domain/types';
import { ContactFormModal } from './ContactFormModal';
import { toTelUrl, toWhatsAppUrl } from '../../utils/phone';

export function ContactsPage({ kind }: { kind: 'customer' | 'vendor' }) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const api = kind === 'customer' ? window.api.customers : window.api.vendors;
  const title = kind === 'customer' ? 'Customers' : 'Vendors';

  async function refresh() {
    const result = await api.list();
    if (result.ok) setContacts(result.data);
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  async function handleDeactivate(id: number) {
    await api.deactivate(id);
    refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-brand-900">{title}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {kind === 'customer' ? 'Your customer contact list.' : 'Your vendor contact list — pick a vendor when entering a bill in Purchases.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setShowModal(true);
          }}
          className="rounded bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
        >
          + Add {kind === 'customer' ? 'Customer' : 'Vendor'}
        </button>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        {contacts.length === 0 ? (
          <p className="text-sm text-gray-400">No {title.toLowerCase()} yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-400">
                <th className="pb-2">Name</th>
                <th className="pb-2">Email</th>
                <th className="pb-2">Phone</th>
                <th className="pb-2">Status</th>
                <th className="pb-2" />
              </tr>
            </thead>
            <tbody>
              {contacts.map((c) => (
                <tr key={c.id} className="border-b border-gray-100">
                  <td className="py-2 font-medium text-gray-800">{c.name}</td>
                  <td className="py-2 text-gray-600">
                    {c.email ? (
                      <a href={`mailto:${c.email}`} className="hover:underline">
                        {c.email}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-2 text-gray-600">
                    {c.phone ? (
                      <span className="flex items-center gap-2">
                        <a href={toTelUrl(c.phone)} className="hover:underline">
                          {c.phone}
                        </a>
                        <a href={toWhatsAppUrl(c.phone, `Hi ${c.name}, `)} target="_blank" rel="noreferrer" title="WhatsApp">
                          💬
                        </a>
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-2">
                    <span className={`rounded px-1.5 py-0.5 text-xs ${c.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-500'}`}>
                      {c.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-2 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(c);
                        setShowModal(true);
                      }}
                      className="mr-2 text-xs font-medium text-brand-600 hover:underline"
                    >
                      Edit
                    </button>
                    {c.isActive && (
                      <button type="button" onClick={() => handleDeactivate(c.id)} className="text-xs font-medium text-gray-400 hover:underline">
                        Deactivate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ContactFormModal open={showModal} onClose={() => setShowModal(false)} onSaved={refresh} editing={editing} kind={kind} />
    </div>
  );
}
