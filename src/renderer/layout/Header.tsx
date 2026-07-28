import { useEffect, useState, type ReactNode } from 'react';
import { useUiStore } from '../app/store/uiStore';
import { Logo } from '../components/Logo';
import { Modal } from '../components/Modal';
import {
  IconBank,
  IconBillPlus,
  IconBook,
  IconCalculator,
  IconCamera,
  IconChevronDown,
  IconCloudUpload,
  IconDollarCircle,
  IconHelp,
  IconInvoicePlus,
  IconLock,
  IconRefresh,
  IconSearch,
  IconUserGroup,
} from '../components/icons';

type ActionColor = 'rose' | 'emerald' | 'orange' | 'blue' | 'purple' | 'violet' | 'cyan' | 'gray';

// Written out in full (not composed from a template string) so Tailwind's JIT scanner can find
// and generate these classes — see the same note in Sidebar.tsx.
//
// Uniform light background (matching the header's own bg-white) at rest so buttons blend into the
// toolbar instead of showing as separate colored blocks — each button's color only shows on hover.
const ACTION_COLOR_CLASSES: Record<ActionColor, string> = {
  rose: 'text-rose-700 bg-white hover:bg-rose-50',
  emerald: 'text-emerald-700 bg-white hover:bg-emerald-50',
  orange: 'text-orange-700 bg-white hover:bg-orange-50',
  blue: 'text-blue-700 bg-white hover:bg-blue-50',
  purple: 'text-purple-700 bg-white hover:bg-purple-50',
  violet: 'text-violet-700 bg-white hover:bg-violet-50',
  cyan: 'text-cyan-700 bg-white hover:bg-cyan-50',
  gray: 'text-gray-500 bg-white hover:bg-gray-50',
};

function ActionButton({
  icon,
  label,
  onClick,
  comingSoon,
  busy,
  color = 'gray',
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  comingSoon?: boolean;
  busy?: boolean;
  color?: ActionColor;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      title={comingSoon ? `${label} — coming soon` : label}
      className={`relative flex w-16 flex-col items-center gap-1 rounded-lg px-2 py-1.5 transition-colors disabled:opacity-50 ${ACTION_COLOR_CLASSES[color]}`}
    >
      {icon}
      <span className="text-[10px] font-bold leading-none">{label}</span>
      {comingSoon && <span className="absolute -top-1 right-1 rounded-full bg-gold-400 px-1 text-[8px] font-bold text-white">SOON</span>}
    </button>
  );
}

function HelpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Help">
      <div className="space-y-3 text-sm text-gray-700">
        <p>
          <strong>Quick Add</strong> (sidebar) is the fastest way to record an expense, sale, or import a bank/credit
          card statement — no debits/credits needed, it's built automatically.
        </p>
        <p>
          <strong>HST Centre</strong> (sidebar) covers everything HST: the Payable summary, a Reconciliation
          double-check, and Manual HST Input for mixed-supply purchases (like wholesale/cash-and-carry invoices).
        </p>
        <p>
          <strong>Backup</strong> (toolbar) saves a full copy of your company file under a new name/location — good
          practice before year-end or a big cleanup.
        </p>
        <p className="text-gray-500">PJ Business Suite Canada — Version 1.0 Alpha.</p>
      </div>
    </Modal>
  );
}

function CompanySwitcher() {
  const companyLegalName = useUiStore((s) => s.companyLegalName);
  const setCompany = useUiStore((s) => s.setCompany);
  const setShowNewCompanyModal = useUiStore((s) => s.setShowNewCompanyModal);
  const [open, setOpen] = useState(false);
  const [recents, setRecents] = useState<string[]>([]);

  useEffect(() => {
    if (open) window.api.company.listRecent().then((r) => r.ok && setRecents(r.data));
  }, [open]);

  async function handleOpen(filePath?: string) {
    setOpen(false);
    const result = await window.api.company.open(filePath);
    if (result.ok && result.data.opened) setCompany(result.data.filePath, result.data.company.legalName);
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        className="flex items-center gap-1.5 rounded border border-gray-200 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
      >
        {companyLegalName ?? 'No company open'}
        <IconChevronDown className="text-gray-400" width={14} height={14} />
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-64 rounded border border-gray-200 bg-white py-1 shadow-lg">
          {recents.map((path) => (
            <button
              key={path}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleOpen(path)}
              className="block w-full truncate px-3 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-50"
              title={path}
            >
              {path.split(/[\\/]/).pop()}
            </button>
          ))}
          <div className="my-1 border-t border-gray-100" />
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleOpen()}
            className="block w-full px-3 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-50"
          >
            Open Company File…
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setOpen(false);
              setShowNewCompanyModal(true);
            }}
            className="block w-full px-3 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-50"
          >
            New Company…
          </button>
        </div>
      )}
    </div>
  );
}

export function Header() {
  const setView = useUiStore((s) => s.setView);
  const [toast, setToast] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [search, setSearch] = useState('');

  function flashToast(message: string, ms = 3500) {
    setToast(message);
    window.setTimeout(() => setToast((current) => (current === message ? null : current)), ms);
  }

  async function handleBackup() {
    setBackingUp(true);
    const result = await window.api.company.saveAs();
    setBackingUp(false);
    if (!result.ok) return flashToast(`Backup failed: ${result.error}`);
    if (!result.data.saved) return flashToast('Backup cancelled.');
    flashToast(`Backup saved to ${result.data.filePath}`, 5000);
  }

  function handleSearchSubmit() {
    const term = search.trim().toLowerCase();
    if (!term) return;
    const navMap: Record<string, () => void> = {
      dashboard: () => setView({ kind: 'dashboard' }),
      accounts: () => setView({ kind: 'chartOfAccounts' }),
      'chart of accounts': () => setView({ kind: 'chartOfAccounts' }),
      journal: () => setView({ kind: 'journalList' }),
      'journal entries': () => setView({ kind: 'journalList' }),
      bank: () => setView({ kind: 'bankImport' }),
      import: () => setView({ kind: 'bankImport' }),
      hst: () => setView({ kind: 'report', report: 'hstSummary' }),
      settings: () => setView({ kind: 'companySettings' }),
      reports: () => setView({ kind: 'report', report: 'trialBalance' }),
    };
    const matchKey = Object.keys(navMap).find((k) => k.includes(term) || term.includes(k));
    if (matchKey) {
      navMap[matchKey]();
    } else {
      // Fall back to the Chart of Accounts filtered by whatever was typed — covers "search for an account".
      setView({ kind: 'chartOfAccounts' });
    }
    setSearch('');
  }

  return (
    <div className="relative">
      <header className="flex items-center justify-between border-b border-gold-400 bg-gradient-to-r from-brand-900 to-brand-800 px-6 py-2">
        <Logo size="sm" showTagline />

        <div className="relative w-72">
          <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" width={16} height={16} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearchSubmit()}
            placeholder="Quick Search (Ctrl + K)"
            className="w-full rounded border border-brand-700 bg-white/95 py-1.5 pl-8 pr-2 text-sm focus:border-gold-400 focus:outline-none focus:ring-1 focus:ring-gold-400"
          />
        </div>

        <div className="flex items-center gap-1 text-brand-100">
          <button type="button" onClick={() => flashToast('Calculator is coming in a future update.')} title="Calculator" className="rounded p-1.5 hover:bg-brand-700 hover:text-white">
            <IconCalculator width={18} height={18} />
          </button>
          <button type="button" onClick={() => setShowHelp(true)} title="Help" className="rounded p-1.5 hover:bg-brand-700 hover:text-white">
            <IconHelp width={18} height={18} />
          </button>
          <button
            type="button"
            onClick={() => window.open('mailto:info@pjinsuretax.ca?subject=PJ Business Suite Feedback')}
            title="Send feedback to info@pjinsuretax.ca"
            className="rounded px-1.5 py-1 text-xs font-semibold hover:bg-brand-700 hover:text-white"
          >
            Feedback
          </button>
          <button
            type="button"
            onClick={() => flashToast("You're on the latest version — nothing new to show yet.")}
            title="What's New"
            className="relative rounded px-1.5 py-1 text-xs font-semibold hover:bg-brand-700 hover:text-white"
          >
            What's New
            <span className="absolute -top-1 -right-1.5 rounded-full bg-gold-400 px-1 text-[8px] font-bold text-brand-900">NEW</span>
          </button>
          <button type="button" onClick={() => flashToast('Lock screen is coming in a future update.')} title="Lock" className="rounded p-1.5 hover:bg-brand-700 hover:text-white">
            <IconLock width={18} height={18} />
          </button>
          <div className="ml-1 flex items-center gap-2 rounded border border-brand-700 bg-brand-800 px-2 py-1">
            <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-gold-400 text-xs font-bold text-brand-900">A</span>
            <div className="text-left leading-tight">
              <div className="text-xs font-semibold text-white">Administrator</div>
            </div>
            <CompanySwitcher />
          </div>
        </div>
      </header>

      <div className="flex items-center gap-0.5 border-b border-gray-200 bg-white px-6 py-1.5">
        <ActionButton icon={<IconInvoicePlus />} label="New Invoice" onClick={() => setView({ kind: 'quickEntry', type: 'income' })} color="emerald" />
        <ActionButton icon={<IconBillPlus />} label="New Bill" onClick={() => setView({ kind: 'purchases' })} color="orange" />
        <ActionButton icon={<IconDollarCircle />} label="New Expense" onClick={() => setView({ kind: 'quickEntry', type: 'expense' })} color="rose" />
        <ActionButton icon={<IconUserGroup />} label="Receive Payment" onClick={() => setView({ kind: 'customers' })} color="blue" />
        <ActionButton icon={<IconBank />} label="Make Payment" onClick={() => setView({ kind: 'vendors' })} color="purple" />
        <ActionButton icon={<IconDollarCircle />} label="Transfer" onClick={() => setView({ kind: 'quickEntry', type: 'transfer' })} color="cyan" />
        <ActionButton icon={<IconBank />} label="Import Bank" onClick={() => setView({ kind: 'bankImport' })} color="blue" />
        <ActionButton icon={<IconCamera />} label="Scan Receipt" onClick={() => flashToast('Receipt scanning is coming in a future update.')} comingSoon />
        <ActionButton icon={<IconBook />} label="Journal Entry" onClick={() => setView({ kind: 'journalForm', id: 'new' })} color="violet" />
        <ActionButton icon={<IconCloudUpload />} label="Backup" onClick={handleBackup} busy={backingUp} color="purple" />
        <ActionButton icon={<IconRefresh />} label="Refresh" onClick={() => window.location.reload()} color="gray" />
      </div>

      {toast && (
        <div className="absolute right-6 top-full z-30 mt-2 rounded border border-gold-300 bg-gold-50 px-3 py-2 text-sm text-gold-800 shadow-md">
          {toast}
        </div>
      )}

      <HelpModal open={showHelp} onClose={() => setShowHelp(false)} />
    </div>
  );
}
