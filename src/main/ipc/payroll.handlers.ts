import { calculatePayrollRunSchema, newEmployeeSchema, postPayrollRunSchema, savePayrollRunSchema, updateEmployeeSchema } from '@shared/validation/schemas';
import { calculatePay, type PayCalculationResult } from '@shared/domain/payroll/calculatePay';
import { buildPayrollJournalLines } from '@shared/domain/payroll/buildPayrollJournalLines';
import { getCurrentDb } from '../companyFile';
import { getAllEmployees, getAllPayrollRuns, getEmployeeById, getPayrollRunById, getYtdPayrollTotals, getYtdPaystubTotals, type YtdPaystubTotals } from '../db/queries';
import { mapEmployeeRow, mapPayrollRunRow } from '../db/mappers';
import { ensureAccountByName } from '../db/ensureAccount';
import { journalCreate, journalPost } from './journal.handlers';
import { companyGet } from './company.handlers';
import type { AppDb } from '../db/schema';
import type { CompanyInfo, Employee, PayrollRun } from '@shared/domain/types';

export async function employeesList() {
  const db = getCurrentDb();
  return getAllEmployees(db);
}

export async function employeesGet(id: number) {
  const db = getCurrentDb();
  const employee = await getEmployeeById(db, id);
  if (!employee) throw new Error(`Employee ${id} not found.`);
  return employee;
}

export async function employeesCreate(input: unknown) {
  const payload = newEmployeeSchema.parse(input);
  const db = getCurrentDb();
  const inserted = await db
    .insertInto('employees')
    .values({
      name: payload.name,
      province: payload.province,
      payType: payload.payType,
      hourlyRateCents: payload.hourlyRateCents,
      annualSalaryCents: payload.annualSalaryCents,
      payPeriodsPerYear: payload.payPeriodsPerYear,
      vacationPayRate: payload.vacationPayRate,
      sinLastFour: payload.sinLastFour,
      isActive: 1,
    })
    .returningAll()
    .executeTakeFirstOrThrow();
  return mapEmployeeRow(inserted);
}

export async function employeesUpdate(input: unknown) {
  const { id, patch } = updateEmployeeSchema.parse(input);
  const db = getCurrentDb();
  const updateValues: Record<string, unknown> = {};
  if (patch.name !== undefined) updateValues.name = patch.name;
  if (patch.province !== undefined) updateValues.province = patch.province;
  if (patch.payType !== undefined) updateValues.payType = patch.payType;
  if (patch.hourlyRateCents !== undefined) updateValues.hourlyRateCents = patch.hourlyRateCents;
  if (patch.annualSalaryCents !== undefined) updateValues.annualSalaryCents = patch.annualSalaryCents;
  if (patch.payPeriodsPerYear !== undefined) updateValues.payPeriodsPerYear = patch.payPeriodsPerYear;
  if (patch.vacationPayRate !== undefined) updateValues.vacationPayRate = patch.vacationPayRate;
  if (patch.sinLastFour !== undefined) updateValues.sinLastFour = patch.sinLastFour;
  if (patch.isActive !== undefined) updateValues.isActive = patch.isActive ? 1 : 0;
  if (Object.keys(updateValues).length > 0) {
    await db.updateTable('employees').set(updateValues).where('id', '=', id).execute();
  }
  return employeesGet(id);
}

export async function employeesDeactivate(id: number) {
  const db = getCurrentDb();
  await db.updateTable('employees').set({ isActive: 0 }).where('id', '=', id).execute();
  return employeesGet(id);
}

export async function payrollRunsList(employeeId?: number) {
  const db = getCurrentDb();
  return getAllPayrollRuns(db, employeeId);
}

export async function payrollRunsGet(id: number) {
  const db = getCurrentDb();
  const run = await getPayrollRunById(db, id);
  if (!run) throw new Error(`Payroll run ${id} not found.`);
  return run;
}

async function computePayForInput(
  db: AppDb,
  input: ReturnType<typeof calculatePayrollRunSchema.parse>,
): Promise<{ employee: Awaited<ReturnType<typeof getEmployeeById>>; pay: PayCalculationResult }> {
  const employee = await getEmployeeById(db, input.employeeId);
  if (!employee) throw new Error(`Employee ${input.employeeId} not found.`);

  const ytd = await getYtdPayrollTotals(db, input.employeeId, input.payPeriodStart);
  const pay = calculatePay({
    profile: {
      payType: employee.payType,
      hourlyRateCents: employee.hourlyRateCents,
      annualSalaryCents: employee.annualSalaryCents,
      payPeriodsPerYear: employee.payPeriodsPerYear,
      vacationPayRate: employee.vacationPayRate,
    },
    regularHours: input.regularHours ?? undefined,
    overtimeHours: input.overtimeHours ?? undefined,
    overtimeMultiplier: input.overtimeMultiplier,
    incomeTaxCents: input.incomeTaxCents,
    ytdBeforeThisPeriod: ytd,
  });
  return { employee, pay };
}

/** Preview-only: computes what a pay run WOULD look like without saving anything, so the UI can
 * show live CPP/EI/net-pay figures as the accountant edits hours or the manual income tax box. */
export async function payrollRunsCalculate(input: unknown) {
  const payload = calculatePayrollRunSchema.parse(input);
  const db = getCurrentDb();
  const { pay } = await computePayForInput(db, payload);
  return pay;
}

export async function payrollRunsCreate(input: unknown) {
  const payload = savePayrollRunSchema.parse(input);
  const db = getCurrentDb();
  const { pay } = await computePayForInput(db, payload);

  if (pay.netPayCents < 0) {
    throw new Error('Net pay is negative — the entered income tax amount exceeds gross pay plus vacation pay minus CPP/EI. Check the PDOC figure.');
  }

  const inserted = await db
    .insertInto('payrollRuns')
    .values({
      employeeId: payload.employeeId,
      payPeriodStart: payload.payPeriodStart,
      payPeriodEnd: payload.payPeriodEnd,
      payDate: payload.payDate,
      regularHours: payload.regularHours,
      overtimeHours: payload.overtimeHours,
      grossPayCents: pay.grossPayCents,
      vacationPayCents: pay.vacationPayCents,
      cpp1EmployeeCents: pay.cpp1EmployeeCents,
      cpp1EmployerCents: pay.cpp1EmployerCents,
      cpp2EmployeeCents: pay.cpp2EmployeeCents,
      cpp2EmployerCents: pay.cpp2EmployerCents,
      eiEmployeeCents: pay.eiEmployeeCents,
      eiEmployerCents: pay.eiEmployerCents,
      incomeTaxCents: pay.incomeTaxCents,
      netPayCents: pay.netPayCents,
      status: 'draft',
      journalEntryId: null,
    })
    .returningAll()
    .executeTakeFirstOrThrow();

  return mapPayrollRunRow(inserted);
}

export async function payrollRunsDelete(id: number) {
  const db = getCurrentDb();
  const run = await payrollRunsGet(id);
  if (run.status !== 'draft') throw new Error('Only draft pay runs can be deleted.');
  await db.deleteFrom('payrollRuns').where('id', '=', id).execute();
  return { deleted: true } as const;
}

/** Posts a draft pay run: builds the GL journal entry (wages expense, payroll remittances
 * payable, net pay out of the chosen bank account), posts it through the same validated pipeline
 * every other journal entry goes through, then marks the run posted and links the entry. */
export async function payrollRunsPost(input: unknown) {
  const { id, bankAccountId } = postPayrollRunSchema.parse(input);
  const db = getCurrentDb();
  const run = await payrollRunsGet(id);
  if (run.status !== 'draft') throw new Error('Only draft pay runs can be posted.');

  const employee = await getEmployeeById(db, run.employeeId);
  if (!employee) throw new Error(`Employee ${run.employeeId} not found.`);

  const wagesExpenseAccountId = await ensureAccountByName(db, 'Salaries, Wages & Benefits', 'Expense', 'PAYROLL-WAGES', '9200', 'Operating Expense');
  const remittancesPayableAccountId = await ensureAccountByName(
    db,
    'Payroll Remittances Payable',
    'Liability',
    'PAYROLL-REMIT',
    '2300',
    'Current Liability',
  );

  const pay: PayCalculationResult = {
    regularPayCents: run.grossPayCents, // not stored separately once saved; only the total matters for posting
    overtimePayCents: 0,
    grossPayCents: run.grossPayCents,
    vacationPayCents: run.vacationPayCents,
    cpp1EmployeeCents: run.cpp1EmployeeCents,
    cpp1EmployerCents: run.cpp1EmployerCents,
    cpp2EmployeeCents: run.cpp2EmployeeCents,
    cpp2EmployerCents: run.cpp2EmployerCents,
    eiEmployeeCents: run.eiEmployeeCents,
    eiEmployerCents: run.eiEmployerCents,
    incomeTaxCents: run.incomeTaxCents,
    totalEmployeeDeductionsCents: run.cpp1EmployeeCents + run.cpp2EmployeeCents + run.eiEmployeeCents + run.incomeTaxCents,
    netPayCents: run.netPayCents,
    totalEmployerCostCents: run.grossPayCents + run.vacationPayCents + run.cpp1EmployerCents + run.cpp2EmployerCents + run.eiEmployerCents,
    ytdAfterThisPeriod: { pensionableInsurableEarningsCents: 0, cpp1EmployeeCents: 0, cpp2EmployeeCents: 0, eiEmployeeCents: 0 },
  };

  const lines = buildPayrollJournalLines(pay, { wagesExpenseAccountId, remittancesPayableAccountId, bankAccountId }, employee.name);

  const created = await journalCreate({
    entryDate: run.payDate,
    memo: `Payroll — ${employee.name} (${run.payPeriodStart} to ${run.payPeriodEnd})`,
    reference: `PAYROLL-${run.id}`,
    lines: lines.map((l) => ({ accountId: l.accountId, debitCents: l.debitCents, creditCents: l.creditCents, description: l.description })),
  });
  const posted = await journalPost(created.id);

  const updated = await db
    .updateTable('payrollRuns')
    .set({ status: 'posted', journalEntryId: posted.id })
    .where('id', '=', id)
    .returningAll()
    .executeTakeFirstOrThrow();

  return mapPayrollRunRow(updated);
}

export interface PaystubData {
  run: PayrollRun;
  employee: Employee;
  company: CompanyInfo;
  ytdThroughThisRun: YtdPaystubTotals;
}

/** Everything a printable paystub needs in one call — the run itself, the employee it's for, the
 * employer's info for the header, and year-to-date totals accumulated by pay date up through and
 * including this run. */
export async function payrollRunsGetPaystub(id: number): Promise<PaystubData> {
  const db = getCurrentDb();
  const run = await payrollRunsGet(id);
  const employee = await getEmployeeById(db, run.employeeId);
  if (!employee) throw new Error(`Employee ${run.employeeId} not found.`);
  const company = await companyGet();
  const ytdThroughThisRun = await getYtdPaystubTotals(db, run.employeeId, run.payDate);
  return { run, employee, company, ytdThroughThisRun };
}
