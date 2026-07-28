import { useEffect, useState } from 'react';
import { useIpcQuery } from '../../hooks/useIpcQuery';
import { FiscalPeriodsPanel } from './FiscalPeriodsPanel';
import { BUSINESS_TYPES, BUSINESS_TYPE_EXPENSE_CATEGORIES } from '@shared/domain/businessTypes';

interface CoaTemplateOption {
  id: string;
  label: string;
  description: string;
}

export function CompanySettingsPage() {
  const { data: company, reload } = useIpcQuery(() => window.api.company.get(), []);
  const [legalName, setLegalName] = useState('');
  const [fiscalMonth, setFiscalMonth] = useState(12);
  const [fiscalDay, setFiscalDay] = useState(31);
  const [baseCurrency, setBaseCurrency] = useState('CAD');
  const [businessNumber, setBusinessNumber] = useState('');
  const [businessType, setBusinessType] = useState('general');
  const [saved, setSaved] = useState(false);
  const [templates, setTemplates] = useState<CoaTemplateOption[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [templateMessage, setTemplateMessage] = useState<string | null>(null);
  const [loadingTemplate, setLoadingTemplate] = useState(false);
  const [categoryMessage, setCategoryMessage] = useState<string | null>(null);
  const [addingCategories, setAddingCategories] = useState(false);
  const [quickMethodEnabled, setQuickMethodEnabled] = useState(false);
  const [quickMethodRate, setQuickMethodRate] = useState(8.5);

  useEffect(() => {
    if (!company) return;
    setLegalName(company.legalName);
    setFiscalMonth(company.fiscalYearEndMonth);
    setFiscalDay(company.fiscalYearEndDay);
    setBaseCurrency(company.baseCurrency);
    setBusinessNumber(company.businessNumber ?? '');
    setBusinessType(company.businessType ?? 'general');
    setQuickMethodEnabled(company.hstQuickMethodEnabled);
    setQuickMethodRate(company.hstQuickMethodRate ?? 8.5);
  }, [company]);

  useEffect(() => {
    window.api.accounts.listTemplates().then((r) => {
      if (!r.ok) return;
      setTemplates(r.data);
      setSelectedTemplateId((current) => current || r.data[0]?.id || '');
    });
  }, []);

  async function handleSave() {
    setSaved(false);
    const result = await window.api.company.update({
      legalName,
      fiscalYearEndMonth: fiscalMonth,
      fiscalYearEndDay: fiscalDay,
      baseCurrency,
      businessNumber: businessNumber || null,
      businessType,
      hstQuickMethodEnabled: quickMethodEnabled,
      hstQuickMethodRate: quickMethodRate,
    });
    if (result.ok) {
      setSaved(true);
      reload();
    }
  }

  async function handleAddSuggestedCategories() {
    const categories = BUSINESS_TYPE_EXPENSE_CATEGORIES[businessType] ?? [];
    if (!categories.length) return;
    setAddingCategories(true);
    setCategoryMessage(null);
    const existingResult = await window.api.accounts.list({});
    if (!existingResult.ok) {
      setAddingCategories(false);
      setCategoryMessage(existingResult.error);
      return;
    }
    const existingNames = new Set(existingResult.data.map((a) => a.name.toLowerCase()));
    const existingCodes = new Set(existingResult.data.map((a) => a.code));
    let nextCode = 5200;
    function nextFreeCode(): string {
      while (existingCodes.has(String(nextCode))) nextCode++;
      const code = String(nextCode);
      existingCodes.add(code);
      return code;
    }

    let added = 0;
    for (const category of categories) {
      if (existingNames.has(category.name.toLowerCase())) continue;
      const result = await window.api.accounts.create({
        code: nextFreeCode(),
        name: category.name,
        accountType: 'Expense',
        accountSubtype: category.accountSubtype,
        gifiCode: category.gifiCode,
      });
      if (result.ok) added++;
    }
    setAddingCategories(false);
    setCategoryMessage(added > 0 ? `Added ${added} suggested categor${added === 1 ? 'y' : 'ies'} to your Chart of Accounts.` : 'All suggested categories already exist in your Chart of Accounts.');
  }

  async function handleLoadTemplate() {
    if (!selectedTemplateId) return;
    setLoadingTemplate(true);
    setTemplateMessage(null);
    const result = await window.api.accounts.seedFromTemplate(selectedTemplateId);
    setLoadingTemplate(false);
    const label = templates.find((t) => t.id === selectedTemplateId)?.label ?? selectedTemplateId;
    setTemplateMessage(result.ok ? `Added accounts from the "${label}" template.` : result.error);
  }

  return (
    <div className="max-w-2xl space-y-8">
      <section>
        <h2 className="mb-3 text-sm font-semibold text-gray-700">Company Information</h2>
        <div className="space-y-3 rounded border border-gray-200 bg-white p-4">
          <label className="block text-sm">
            <span className="text-gray-600">Legal Name</span>
            <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5" value={legalName} onChange={(e) => setLegalName(e.target.value)} />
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
              <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5" value={businessNumber} onChange={(e) => setBusinessNumber(e.target.value)} />
            </label>
          </div>
          <label className="block text-sm">
            <span className="text-gray-600">Business Type</span>
            <select
              className="mt-1 w-full rounded border border-gray-300 bg-white px-2 py-1.5"
              value={businessType}
              onChange={(e) => setBusinessType(e.target.value)}
            >
              {BUSINESS_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-xs text-gray-400">Surfaces trade-relevant categories first in Quick Entry — every account is always still available.</span>
          </label>
          <div className="flex items-center gap-3">
            <button type="button" onClick={handleSave} className="rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
              Save
            </button>
            {saved && <span className="text-sm text-green-600">Saved.</span>}
          </div>
        </div>
      </section>

      {BUSINESS_TYPE_EXPENSE_CATEGORIES[businessType]?.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold text-gray-700">Suggested Categories for This Business</h2>
          <div className="space-y-3 rounded border border-gray-200 bg-white p-4">
            <p className="text-sm text-gray-500">
              Common expense categories for {BUSINESS_TYPES.find((t) => t.id === businessType)?.label} — add any missing ones to your Chart of Accounts in one click.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {BUSINESS_TYPE_EXPENSE_CATEGORIES[businessType].map((c) => (
                <span key={c.name} className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-800">
                  {c.name}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={addingCategories}
                onClick={handleAddSuggestedCategories}
                className="rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {addingCategories ? 'Adding…' : 'Add These Categories'}
              </button>
              {categoryMessage && <span className="text-sm text-gray-600">{categoryMessage}</span>}
            </div>
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold text-gray-700">HST Quick Method</h2>
        <div className="space-y-3 rounded border border-gray-200 bg-white p-4">
          <p className="text-sm text-gray-500">
            Under CRA's Quick Method, you still charge customers the full HST rate, but remit a flat percentage of your tax-included
            sales instead of tracking input tax credits — you keep the difference. The remittance rate depends on your province and
            business category (there's also a 1% credit on the first $30,000 of eligible sales in your first year) — confirm your exact
            rate with CRA or your accountant before relying on this.
          </p>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={quickMethodEnabled} onChange={(e) => setQuickMethodEnabled(e.target.checked)} />
            <span className="text-gray-600">Use the Quick Method for this company</span>
          </label>
          <label className="block text-sm">
            <span className="text-gray-600">Remittance Rate (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              step={0.1}
              className="mt-1 w-32 rounded border border-gray-300 px-2 py-1.5"
              value={quickMethodRate}
              onChange={(e) => setQuickMethodRate(Number(e.target.value))}
            />
          </label>
          <div className="flex items-center gap-3">
            <button type="button" onClick={handleSave} className="rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
              Save
            </button>
            {saved && <span className="text-sm text-green-600">Saved.</span>}
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-gray-700">Chart of Accounts Templates</h2>
        <div className="space-y-3 rounded border border-gray-200 bg-white p-4">
          <p className="text-sm text-gray-500">Add a starter set of accounts on top of what you already have. Existing account codes are left untouched.</p>
          <div className="flex items-end gap-3">
            <label className="block flex-1 text-sm">
              <span className="text-gray-600">Template</span>
              <select
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2 py-1.5"
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              disabled={!selectedTemplateId || loadingTemplate}
              onClick={handleLoadTemplate}
              className="rounded bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              Load
            </button>
          </div>
          {selectedTemplateId && (
            <p className="text-xs text-gray-400">{templates.find((t) => t.id === selectedTemplateId)?.description}</p>
          )}
          {templateMessage && <p className="text-sm text-gray-600">{templateMessage}</p>}
        </div>
      </section>

      <section>
        <div className="rounded border border-gray-200 bg-white p-4">
          <FiscalPeriodsPanel />
        </div>
      </section>
    </div>
  );
}
