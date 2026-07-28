import { describe, expect, it } from 'vitest';
import { calculatePay, ZERO_YTD_TOTALS, type EmployeePayProfile } from './calculatePay';
import { buildPayrollJournalLines } from './buildPayrollJournalLines';

const profile: EmployeePayProfile = {
  payType: 'Hourly',
  hourlyRateCents: 1725,
  annualSalaryCents: null,
  payPeriodsPerYear: 26,
  vacationPayRate: 0.04,
};

describe('buildPayrollJournalLines', () => {
  it('always balances (debits equal credits) regardless of income tax entered', () => {
    for (const incomeTaxCents of [0, 22_027, 50_000]) {
      const pay = calculatePay({ profile, regularHours: 88, overtimeHours: 6, incomeTaxCents, ytdBeforeThisPeriod: ZERO_YTD_TOTALS });
      const lines = buildPayrollJournalLines(pay, { wagesExpenseAccountId: 1, remittancesPayableAccountId: 2, bankAccountId: 3 }, 'Test Employee');
      const totalDebits = lines.reduce((sum, l) => sum + l.debitCents, 0);
      const totalCredits = lines.reduce((sum, l) => sum + l.creditCents, 0);
      expect(totalDebits).toBe(totalCredits);
    }
  });

  it('omits the net pay line entirely when net pay is exactly zero', () => {
    const pay = calculatePay({ profile, regularHours: 88, ytdBeforeThisPeriod: ZERO_YTD_TOTALS });
    const zeroNetPay = { ...pay, incomeTaxCents: pay.grossPayCents + pay.vacationPayCents - pay.totalEmployeeDeductionsCents + pay.incomeTaxCents, netPayCents: 0 };
    const lines = buildPayrollJournalLines(zeroNetPay, { wagesExpenseAccountId: 1, remittancesPayableAccountId: 2, bankAccountId: 3 }, 'Test Employee');
    expect(lines.some((l) => l.accountId === 3)).toBe(false);
  });
});
