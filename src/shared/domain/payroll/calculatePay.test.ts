import { describe, expect, it } from 'vitest';
import { calculatePay, ZERO_YTD_TOTALS, type EmployeePayProfile } from './calculatePay';

const biweeklyHourlyProfile: EmployeePayProfile = {
  payType: 'Hourly',
  hourlyRateCents: 1725,
  annualSalaryCents: null,
  payPeriodsPerYear: 26,
  vacationPayRate: 0.04,
};

describe('calculatePay — golden fixture (matches real CRA PDOC output from source spreadsheet)', () => {
  it('reproduces the exact CPP/EI figures CRA PDOC computed for $17.25/hr x 88hrs biweekly', () => {
    const result = calculatePay({
      profile: biweeklyHourlyProfile,
      regularHours: 88,
      overtimeHours: 0,
      ytdBeforeThisPeriod: ZERO_YTD_TOTALS,
    });

    expect(result.grossPayCents).toBe(151_800); // $1,518.00
    expect(result.vacationPayCents).toBe(6_072); // $60.72
    expect(result.cpp1EmployeeCents).toBe(8_592); // $85.92 — matches PDOC
    expect(result.cpp2EmployeeCents).toBe(0);
    expect(result.eiEmployeeCents).toBe(2_573); // $25.73 — matches PDOC
    expect(result.cpp1EmployerCents).toBe(8_592);
    expect(result.eiEmployerCents).toBe(3_602); // $36.02 — matches PDOC employer EI
  });

  it('net pay matches PDOC when the same income tax figure is entered', () => {
    const result = calculatePay({
      profile: biweeklyHourlyProfile,
      regularHours: 88,
      overtimeHours: 0,
      incomeTaxCents: 22_027, // $220.27, PDOC's figure for this example
      ytdBeforeThisPeriod: ZERO_YTD_TOTALS,
    });
    // PDOC's "Employee deductions" total was $331.92, and net = gross+vacation - deductions.
    expect(result.totalEmployeeDeductionsCents).toBe(8_592 + 0 + 2_573 + 22_027);
    expect(result.netPayCents).toBe(151_800 + 6_072 - (8_592 + 2_573 + 22_027));
  });
});

describe('calculatePay — overtime', () => {
  it('pays overtime hours at 1.5x the hourly rate by default', () => {
    const result = calculatePay({
      profile: biweeklyHourlyProfile,
      regularHours: 80,
      overtimeHours: 10,
      ytdBeforeThisPeriod: ZERO_YTD_TOTALS,
    });
    expect(result.regularPayCents).toBe(Math.round(1725 * 80));
    expect(result.overtimePayCents).toBe(Math.round(1725 * 1.5 * 10));
    expect(result.grossPayCents).toBe(result.regularPayCents + result.overtimePayCents);
  });

  it('supports a custom overtime multiplier', () => {
    const result = calculatePay({
      profile: biweeklyHourlyProfile,
      regularHours: 80,
      overtimeHours: 10,
      overtimeMultiplier: 2,
      ytdBeforeThisPeriod: ZERO_YTD_TOTALS,
    });
    expect(result.overtimePayCents).toBe(Math.round(1725 * 2 * 10));
  });
});

describe('calculatePay — salary', () => {
  it('divides annual salary by pay periods per year, with no overtime', () => {
    const result = calculatePay({
      profile: { payType: 'Salary', hourlyRateCents: null, annualSalaryCents: 6_000_000, payPeriodsPerYear: 24, vacationPayRate: 0.04 },
      overtimeHours: 5, // ignored for salaried employees
      ytdBeforeThisPeriod: ZERO_YTD_TOTALS,
    });
    expect(result.regularPayCents).toBe(250_000);
    expect(result.overtimePayCents).toBe(0);
  });
});

describe('calculatePay — CPP1 annual maximum', () => {
  it('stops deducting CPP1 once the employee has already hit the annual max YTD', () => {
    const result = calculatePay({
      profile: biweeklyHourlyProfile,
      regularHours: 88,
      ytdBeforeThisPeriod: { ...ZERO_YTD_TOTALS, cpp1EmployeeCents: 423_045 },
    });
    expect(result.cpp1EmployeeCents).toBe(0);
    expect(result.cpp1EmployerCents).toBe(0);
  });

  it('caps a partial period so YTD never exceeds the annual max', () => {
    const result = calculatePay({
      profile: biweeklyHourlyProfile,
      regularHours: 88,
      ytdBeforeThisPeriod: { ...ZERO_YTD_TOTALS, cpp1EmployeeCents: 423_045 - 100 },
    });
    expect(result.cpp1EmployeeCents).toBe(100);
    expect(result.ytdAfterThisPeriod.cpp1EmployeeCents).toBe(423_045);
  });
});

describe('calculatePay — CPP2 kicks in once YMPE is crossed', () => {
  it('splits a period straddling the YMPE boundary between CPP1 and CPP2', () => {
    // YMPE is $74,600. Put YTD pensionable earnings at $74,000 (7,400,000 cents) so this
    // period's ~$1,578.72 pushes past the boundary into CPP2 territory.
    const result = calculatePay({
      profile: biweeklyHourlyProfile,
      regularHours: 88,
      ytdBeforeThisPeriod: { ...ZERO_YTD_TOTALS, pensionableInsurableEarningsCents: 74_000_00 },
    });
    // Band above YMPE this period: (74,000+1,578.72) - 74,600 = 978.72 -> at 4% = ~39.15
    expect(result.cpp2EmployeeCents).toBeGreaterThan(0);
    expect(result.cpp1EmployeeCents).toBeGreaterThan(0);
  });

  it('charges pure CPP2 once fully past YMPE', () => {
    const result = calculatePay({
      profile: biweeklyHourlyProfile,
      regularHours: 88,
      ytdBeforeThisPeriod: { ...ZERO_YTD_TOTALS, pensionableInsurableEarningsCents: 75_000_00 },
    });
    expect(result.cpp1EmployeeCents).toBe(0);
    expect(result.cpp2EmployeeCents).toBeGreaterThan(0);
  });
});

describe('calculatePay — EI annual maximum', () => {
  it('stops deducting EI once YTD has hit the annual max employee premium', () => {
    const result = calculatePay({
      profile: biweeklyHourlyProfile,
      regularHours: 88,
      ytdBeforeThisPeriod: { ...ZERO_YTD_TOTALS, eiEmployeeCents: 112_307 },
    });
    expect(result.eiEmployeeCents).toBe(0);
    expect(result.eiEmployerCents).toBe(0);
  });
});
