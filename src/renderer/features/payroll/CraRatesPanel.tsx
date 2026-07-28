import type { ReactNode } from 'react';
import { CRA_PAYROLL_RATES_2026 } from '@shared/domain/payroll/craRates2026';
import { Money } from '../../components/Money';

function RateCard({ title, rows }: { title: string; rows: { label: string; value: ReactNode }[] }) {
  return (
    <div className="rounded border border-gold-200 bg-gold-50 p-3">
      <h3 className="text-xs font-bold uppercase tracking-wide text-gold-800">{title}</h3>
      <dl className="mt-1.5 space-y-0.5">
        {rows.map((r) => (
          <div key={r.label} className="flex items-baseline justify-between text-sm">
            <dt className="text-gray-600">{r.label}</dt>
            <dd className="font-semibold text-gray-900">{r.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function CraRatesPanel() {
  const { cpp1, cpp2, ei, defaultVacationPayRate, year } = CRA_PAYROLL_RATES_2026;
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-900">CRA Payroll Rates — {year}</h2>
        <span className="rounded bg-red-50 px-2 py-1 text-xs font-medium text-red-700">
          Verify with CRA's PDOC before filing — rates change every calendar year
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <RateCard
          title="CPP (base)"
          rows={[
            { label: 'Rate', value: `${(cpp1.rate * 100).toFixed(2)}%` },
            { label: 'Basic exemption', value: <Money cents={cpp1.annualBasicExemptionCents} /> },
            { label: 'Max pensionable (YMPE)', value: <Money cents={cpp1.ympeCents} /> },
            { label: 'Max contribution', value: <Money cents={cpp1.maxEmployeeContributionCents} /> },
          ]}
        />
        <RateCard
          title="CPP2 (enhanced)"
          rows={[
            { label: 'Rate', value: `${(cpp2.rate * 100).toFixed(2)}%` },
            { label: 'Ceiling (YAMPE)', value: <Money cents={cpp2.yampeCents} /> },
            { label: 'Max contribution', value: <Money cents={cpp2.maxEmployeeContributionCents} /> },
          ]}
        />
        <RateCard
          title="EI (employee)"
          rows={[
            { label: 'Rate', value: `${(ei.employeeRate * 100).toFixed(2)}%` },
            { label: 'Max insurable earnings', value: <Money cents={ei.maxInsurableEarningsCents} /> },
            { label: 'Max premium', value: <Money cents={ei.maxEmployeeContributionCents} /> },
          ]}
        />
        <RateCard
          title="EI (employer) &amp; Vacation"
          rows={[
            { label: 'Employer multiplier', value: `${ei.employerMultiplier}×` },
            { label: 'Min. vacation pay*', value: `${(defaultVacationPayRate * 100).toFixed(0)}%` },
          ]}
        />
      </div>
      <p className="mt-3 text-xs text-gray-400">
        Outside Quebec. Vacation pay minimum varies by province and years of service — treat 4% as a starting default, not a universal rule.
        Income tax withholding is not auto-calculated here — enter the exact figure from the{' '}
        <a
          href="https://www.canada.ca/en/revenue-agency/services/e-services/digital-services-businesses/payroll-deductions-online-calculator.html"
          target="_blank"
          rel="noreferrer"
          className="text-brand-600 underline"
        >
          CRA's Payroll Deductions Online Calculator (PDOC)
        </a>
        . When an employee stops working, file their Record of Employment through{' '}
        <a
          href="https://www.canada.ca/en/employment-social-development/programs/ei/ei-list/ei-roe/access-roe.html"
          target="_blank"
          rel="noreferrer"
          className="text-brand-600 underline"
        >
          ROE Web
        </a>
        .
      </p>
    </section>
  );
}
