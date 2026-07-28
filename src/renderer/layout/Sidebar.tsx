import type { ReactNode } from 'react';
import { useUiStore, type View } from '../app/store/uiStore';
import { Logo } from '../components/Logo';
import {
  IconArrowsLeftRight,
  IconBook,
  IconBuilding,
  IconCalendar,
  IconCart,
  IconCloudUpload,
  IconFileText,
  IconGear,
  IconHome,
  IconLedger,
  IconPeople,
  IconPercent,
  IconReceipt,
  IconShoppingBag,
  IconUserGroup,
  IconUsers,
} from '../components/icons';

type NavColor = 'blue' | 'emerald' | 'teal' | 'rose' | 'purple' | 'orange' | 'amber' | 'indigo' | 'cyan' | 'sky' | 'fuchsia' | 'violet';

interface NavItem {
  label: string;
  view: View;
  color: NavColor;
  icon: ReactNode;
}

const MAIN_NAV: NavItem[] = [
  { label: 'Dashboard', view: { kind: 'dashboard' }, color: 'blue', icon: <IconHome /> },
  { label: 'Client Reminders', view: { kind: 'clientHub' }, color: 'blue', icon: <IconUsers /> },
  { label: 'Calendar', view: { kind: 'calendar' }, color: 'blue', icon: <IconCalendar /> },
];

const BOOKKEEPING_NAV: NavItem[] = [
  { label: 'Banking', view: { kind: 'bankImport' }, color: 'blue', icon: <IconBuilding /> },
  { label: 'Sales', view: { kind: 'quickEntry', type: 'income' }, color: 'emerald', icon: <IconCart /> },
  { label: 'Customers', view: { kind: 'customers' }, color: 'teal', icon: <IconUserGroup /> },
  { label: 'Expenses', view: { kind: 'quickEntry', type: 'expense' }, color: 'rose', icon: <IconReceipt /> },
  { label: 'Transfer', view: { kind: 'quickEntry', type: 'transfer' }, color: 'purple', icon: <IconArrowsLeftRight /> },
  { label: 'Vendors', view: { kind: 'vendors' }, color: 'orange', icon: <IconBuilding /> },
  { label: 'Purchases', view: { kind: 'purchases' }, color: 'amber', icon: <IconShoppingBag /> },
  { label: 'Payroll', view: { kind: 'payroll' }, color: 'indigo', icon: <IconPeople /> },
];

const ACCOUNTING_NAV: NavItem[] = [
  { label: 'Journal Entries', view: { kind: 'journalList' }, color: 'cyan', icon: <IconBook /> },
  { label: 'General Ledger', view: { kind: 'report', report: 'generalLedger' }, color: 'sky', icon: <IconLedger /> },
  { label: 'HST Centre', view: { kind: 'hstCentre' }, color: 'fuchsia', icon: <IconPercent /> },
  { label: 'Reports', view: { kind: 'reportsHub' }, color: 'violet', icon: <IconLedger /> },
  { label: 'Forms', view: { kind: 'forms' }, color: 'rose', icon: <IconFileText /> },
  { label: 'QuickBooks Import', view: { kind: 'qbImport' }, color: 'teal', icon: <IconCloudUpload /> },
];

// Every Tailwind class below is written out in full (not composed from a template string) so the
// Tailwind JIT compiler can actually find and generate it — dynamically built class names like
// `bg-${color}-600` are invisible to the scanner and silently produce no CSS.
//
// Inactive tabs all share one uniform light background (matching the sidebar's own bg-brand-50) so
// they blend into the sidebar at rest — the per-item color only appears once a tab is selected.
const INACTIVE_NAV_CLASS = 'bg-brand-50 text-brand-900 hover:bg-brand-100';

const COLOR_CLASSES: Record<NavColor, { active: string }> = {
  blue: { active: 'bg-blue-600 text-white shadow-sm' },
  emerald: { active: 'bg-emerald-600 text-white shadow-sm' },
  teal: { active: 'bg-teal-600 text-white shadow-sm' },
  rose: { active: 'bg-rose-600 text-white shadow-sm' },
  purple: { active: 'bg-purple-600 text-white shadow-sm' },
  orange: { active: 'bg-orange-600 text-white shadow-sm' },
  amber: { active: 'bg-amber-600 text-white shadow-sm' },
  indigo: { active: 'bg-indigo-600 text-white shadow-sm' },
  cyan: { active: 'bg-cyan-600 text-white shadow-sm' },
  sky: { active: 'bg-sky-600 text-white shadow-sm' },
  fuchsia: { active: 'bg-fuchsia-600 text-white shadow-sm' },
  violet: { active: 'bg-violet-600 text-white shadow-sm' },
};

function isActive(view: View, current: View): boolean {
  if (view.kind !== current.kind) return false;
  if (view.kind === 'report' && current.kind === 'report') return view.report === current.report;
  if (view.kind === 'quickEntry' && current.kind === 'quickEntry') return view.type === current.type;
  return true;
}

function SectionHeader({ label }: { label: string }) {
  return (
    <div className="mt-4 mb-1 rounded bg-brand-800 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-gold-300 shadow-sm">
      {label}
    </div>
  );
}

function NavButton({ item, emphasized = false }: { item: NavItem; emphasized?: boolean }) {
  const view = useUiStore((s) => s.view);
  const setView = useUiStore((s) => s.setView);
  const active = isActive(item.view, view);

  if (emphasized) {
    return (
      <button
        type="button"
        onClick={() => setView(item.view)}
        className={`flex w-full items-center gap-2.5 rounded px-3 py-2 text-left text-sm font-bold tracking-wide transition-colors ${
          active ? 'bg-gold-500 text-white shadow-sm' : 'text-gold-800 hover:bg-gold-100'
        }`}
      >
        <span className="flex-shrink-0">{item.icon}</span>
        <span className="flex-1">{item.label}</span>
        {active && <span className="text-xs">›</span>}
      </button>
    );
  }

  const colors = COLOR_CLASSES[item.color];
  return (
    <button
      type="button"
      onClick={() => setView(item.view)}
      className={`flex w-full items-center gap-2.5 rounded px-3 py-1.5 text-left text-sm font-bold transition-colors ${active ? colors.active : INACTIVE_NAV_CLASS}`}
    >
      <span className="flex-shrink-0">{item.icon}</span>
      <span className="flex-1">{item.label}</span>
      {active && <span className="text-xs">›</span>}
    </button>
  );
}

export function Sidebar() {
  const setView = useUiStore((s) => s.setView);
  const view = useUiStore((s) => s.view);

  return (
    <aside className="relative flex h-full w-60 flex-shrink-0 flex-col border-r border-brand-200 bg-brand-50 text-brand-900">
      <div className="border-b border-brand-200 px-4 py-4">
        <Logo size="sm" />
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-2">
        {MAIN_NAV.map((item) => (
          <NavButton key={item.label} item={item} emphasized />
        ))}

        <SectionHeader label="Bookkeeping" />
        {BOOKKEEPING_NAV.map((item) => (
          <NavButton key={item.label} item={item} />
        ))}

        <SectionHeader label="Accounting" />
        {ACCOUNTING_NAV.map((item) => (
          <NavButton key={item.label} item={item} />
        ))}

        <SectionHeader label="Admin" />
        <button
          type="button"
          onClick={() => setView({ kind: 'companySettings' })}
          className={`flex w-full items-center gap-2.5 rounded px-3 py-1.5 text-left text-sm font-bold transition-colors ${
            view.kind === 'companySettings' ? 'bg-gray-700 text-white shadow-sm' : INACTIVE_NAV_CLASS
          }`}
        >
          <span className="flex-shrink-0">
            <IconGear />
          </span>
          <span className="flex-1">Settings</span>
          {view.kind === 'companySettings' && <span className="text-xs">›</span>}
        </button>
      </nav>

      <div className="mx-2 mb-3 mt-2 flex-shrink-0 rounded-lg bg-brand-900 p-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-800 text-gold-400">
            <IconBuilding width={18} height={18} />
          </span>
          <div className="text-xs font-bold leading-tight text-white">
            PJ InsureTax Inc.
          </div>
        </div>
        <div className="mt-1.5 text-[10px] leading-snug text-brand-200">
          Smart Tax. Strong Protection. <span className="text-gold-300">Built for Business.</span>
        </div>
      </div>
    </aside>
  );
}
