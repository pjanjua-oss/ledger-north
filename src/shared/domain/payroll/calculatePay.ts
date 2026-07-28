import { CRA_PAYROLL_RATES_2026 } from './craRates2026';

export type PayType = 'Hourly' | 'Salary';

export interface EmployeePayProfile {
  payType: PayType;
  hourlyRateCents: number | null;
  annualSalaryCents: number | null;
  payPeriodsPerYear: number;
  vacationPayRate: number;
}

/** Cumulative figures for the employee for the calendar year, from every prior posted pay run —
 * never stored redundantly, always summed fresh from posted payroll_runs (same principle as
 * account balances being computed from journal_entry_lines rather than cached). */
export interface PayrollYtdTotals {
  pensionableInsurableEarningsCents: number;
  cpp1EmployeeCents: number;
  cpp2EmployeeCents: number;
  eiEmployeeCents: number;
}

export const ZERO_YTD_TOTALS: PayrollYtdTotals = {
  pensionableInsurableEarningsCents: 0,
  cpp1EmployeeCents: 0,
  cpp2EmployeeCents: 0,
  eiEmployeeCents: 0,
};

export interface PayCalculationInput {
  profile: EmployeePayProfile;
  /** Hourly pay type only. */
  regularHours?: number;
  /** Hourly pay type only. Paid at hourlyRate × overtimeMultiplier. */
  overtimeHours?: number;
  overtimeMultiplier?: number;
  /** Income tax cannot be safely auto-computed (full CRA/provincial bracket + TD1 formula) —
   * always a manually entered figure from the CRA's PDOC, same pattern as Manual HST amounts. */
  incomeTaxCents?: number;
  ytdBeforeThisPeriod: PayrollYtdTotals;
}

export interface PayCalculationResult {
  regularPayCents: number;
  overtimePayCents: number;
  grossPayCents: number;
  vacationPayCents: number;
  cpp1EmployeeCents: number;
  cpp1EmployerCents: number;
  cpp2EmployeeCents: number;
  cpp2EmployerCents: number;
  eiEmployeeCents: number;
  eiEmployerCents: number;
  incomeTaxCents: number;
  totalEmployeeDeductionsCents: number;
  netPayCents: number;
  totalEmployerCostCents: number;
  ytdAfterThisPeriod: PayrollYtdTotals;
}

function clamp(value: number, lo: number, hi: number): number {
  return Math.min(Math.max(value, lo), hi);
}

/** Portion of `earningsBase` that lands within [lo, hi] once `before` has already been counted
 * against that band this year — used to slice a single period's pay into the CPP1 / CPP2 /
 * EI bands without needing per-period lookahead. */
function bandedAmount(before: number, after: number, lo: number, hi: number): number {
  return Math.max(0, clamp(after, lo, hi) - clamp(before, lo, hi));
}

export function calculatePay(input: PayCalculationInput): PayCalculationResult {
  const { profile, ytdBeforeThisPeriod: ytd } = input;
  const overtimeMultiplier = input.overtimeMultiplier ?? 1.5;

  let regularPayCents: number;
  let overtimePayCents: number;
  if (profile.payType === 'Hourly') {
    const rate = profile.hourlyRateCents ?? 0;
    regularPayCents = Math.round(rate * (input.regularHours ?? 0));
    overtimePayCents = Math.round(rate * overtimeMultiplier * (input.overtimeHours ?? 0));
  } else {
    regularPayCents = Math.round((profile.annualSalaryCents ?? 0) / profile.payPeriodsPerYear);
    overtimePayCents = 0;
  }
  const grossPayCents = regularPayCents + overtimePayCents;
  const vacationPayCents = Math.round(grossPayCents * profile.vacationPayRate);

  // Vacation pay is itself pensionable and insurable, so both CPP and EI apply to gross + vacation.
  const periodBase = grossPayCents + vacationPayCents;
  const ytdBase = ytd.pensionableInsurableEarningsCents;
  const ytdBaseAfter = ytdBase + periodBase;

  const cpp1 = CRA_PAYROLL_RATES_2026.cpp1;
  const cpp2 = CRA_PAYROLL_RATES_2026.cpp2;
  const ei = CRA_PAYROLL_RATES_2026.ei;

  const periodExemptionCents = Math.round(cpp1.annualBasicExemptionCents / profile.payPeriodsPerYear);
  const cpp1EligibleBase = bandedAmount(ytdBase, ytdBaseAfter, 0, cpp1.ympeCents);
  const cpp1PensionableThisPeriod = Math.max(0, cpp1EligibleBase - periodExemptionCents);
  const cpp1Raw = Math.round(cpp1PensionableThisPeriod * cpp1.rate);
  const cpp1EmployeeCents = clamp(cpp1Raw, 0, cpp1.maxEmployeeContributionCents - ytd.cpp1EmployeeCents);

  const cpp2EligibleBase = bandedAmount(ytdBase, ytdBaseAfter, cpp1.ympeCents, cpp2.yampeCents);
  const cpp2Raw = Math.round(cpp2EligibleBase * cpp2.rate);
  const cpp2EmployeeCents = clamp(cpp2Raw, 0, cpp2.maxEmployeeContributionCents - ytd.cpp2EmployeeCents);

  const eiEligibleBase = bandedAmount(ytdBase, ytdBaseAfter, 0, ei.maxInsurableEarningsCents);
  const eiRaw = Math.round(eiEligibleBase * ei.employeeRate);
  const eiEmployeeCents = clamp(eiRaw, 0, ei.maxEmployeeContributionCents - ytd.eiEmployeeCents);

  const cpp1EmployerCents = cpp1EmployeeCents;
  const cpp2EmployerCents = cpp2EmployeeCents;
  const eiEmployerCents = Math.round(eiEmployeeCents * ei.employerMultiplier);

  const incomeTaxCents = input.incomeTaxCents ?? 0;
  const totalEmployeeDeductionsCents = cpp1EmployeeCents + cpp2EmployeeCents + eiEmployeeCents + incomeTaxCents;
  const netPayCents = grossPayCents + vacationPayCents - totalEmployeeDeductionsCents;
  const totalEmployerCostCents = grossPayCents + vacationPayCents + cpp1EmployerCents + cpp2EmployerCents + eiEmployerCents;

  return {
    regularPayCents,
    overtimePayCents,
    grossPayCents,
    vacationPayCents,
    cpp1EmployeeCents,
    cpp1EmployerCents,
    cpp2EmployeeCents,
    cpp2EmployerCents,
    eiEmployeeCents,
    eiEmployerCents,
    incomeTaxCents,
    totalEmployeeDeductionsCents,
    netPayCents,
    totalEmployerCostCents,
    ytdAfterThisPeriod: {
      pensionableInsurableEarningsCents: ytdBaseAfter,
      cpp1EmployeeCents: ytd.cpp1EmployeeCents + cpp1EmployeeCents,
      cpp2EmployeeCents: ytd.cpp2EmployeeCents + cpp2EmployeeCents,
      eiEmployeeCents: ytd.eiEmployeeCents + eiEmployeeCents,
    },
  };
}
