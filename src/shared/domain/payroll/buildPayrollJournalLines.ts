import type { PayCalculationResult } from './calculatePay';

export interface PayrollJournalAccountIds {
  wagesExpenseAccountId: number;
  remittancesPayableAccountId: number;
  bankAccountId: number;
}

export interface PayrollJournalLine {
  accountId: number;
  debitCents: number;
  creditCents: number;
  description: string;
}

/**
 * Builds the GL lines for one posted pay run. Uses a single combined "Payroll Remittances
 * Payable" liability (matching how CRA actually collects it — CPP + EI + income tax, employee
 * and employer portions together, in one PD7A remittance) rather than separate CPP/EI/tax
 * payable accounts, and a single "Salaries, Wages & Benefits" expense covering gross + vacation
 * pay + the employer's own CPP/EI share. Balances by construction: see calculatePay.test.ts /
 * this file's own tests for the identity that makes debits always equal credits.
 */
export function buildPayrollJournalLines(pay: PayCalculationResult, accounts: PayrollJournalAccountIds, employeeName: string): PayrollJournalLine[] {
  const remittancesCents =
    pay.cpp1EmployeeCents +
    pay.cpp2EmployeeCents +
    pay.eiEmployeeCents +
    pay.incomeTaxCents +
    pay.cpp1EmployerCents +
    pay.cpp2EmployerCents +
    pay.eiEmployerCents;

  const lines: PayrollJournalLine[] = [
    {
      accountId: accounts.wagesExpenseAccountId,
      debitCents: pay.totalEmployerCostCents,
      creditCents: 0,
      description: `Payroll — ${employeeName} (gross, vacation pay, employer CPP/EI)`,
    },
    {
      accountId: accounts.remittancesPayableAccountId,
      debitCents: 0,
      creditCents: remittancesCents,
      description: `Payroll remittances — ${employeeName} (CPP, EI, income tax)`,
    },
    {
      accountId: accounts.bankAccountId,
      debitCents: 0,
      creditCents: pay.netPayCents,
      description: `Net pay — ${employeeName}`,
    },
  ];

  return lines.filter((line) => line.debitCents > 0 || line.creditCents > 0);
}
