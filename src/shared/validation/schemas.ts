import { z } from 'zod';

const ACCOUNT_TYPES = ['Asset', 'Liability', 'Equity', 'Revenue', 'Expense'] as const;
const GIFI_STATEMENT_TYPES = ['BalanceSheet', 'IncomeStatement'] as const;
const TAX_CODES = ['HST', 'NonHST', 'Manual'] as const;
const ISO_DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected an ISO date (YYYY-MM-DD).');

export const newAccountSchema = z.object({
  code: z.string().trim().min(1).max(20),
  name: z.string().trim().min(1).max(200),
  accountType: z.enum(ACCOUNT_TYPES),
  accountSubtype: z.string().trim().max(100).nullable().optional(),
  parentId: z.number().int().positive().nullable().optional(),
  gifiCode: z.string().trim().min(1).max(10).nullable().optional(),
  description: z.string().trim().max(1000).nullable().optional(),
});
export type NewAccountPayload = z.infer<typeof newAccountSchema>;

export const updateAccountSchema = z.object({
  id: z.number().int().positive(),
  patch: newAccountSchema.partial(),
});

export const newGifiCodeSchema = z.object({
  code: z.string().trim().min(1).max(10),
  description: z.string().trim().min(1).max(300),
  statementType: z.enum(GIFI_STATEMENT_TYPES),
  category: z.string().trim().max(100).nullable().optional(),
});

export const updateGifiCodeSchema = z.object({
  code: z.string().trim().min(1).max(10),
  patch: newGifiCodeSchema.omit({ code: true }).partial(),
});

const journalEntryLineSchema = z.object({
  accountId: z.number().int().positive(),
  debitCents: z.number().int().min(0),
  creditCents: z.number().int().min(0),
  description: z.string().trim().max(500).nullable().optional(),
  taxCode: z.enum(TAX_CODES).nullable().optional(),
  manualHstCents: z.number().int().min(0).nullable().optional(),
});

export const newJournalEntrySchema = z.object({
  entryDate: ISO_DATE,
  memo: z.string().trim().max(500).nullable().optional(),
  reference: z.string().trim().max(100).nullable().optional(),
  lines: z.array(journalEntryLineSchema).min(1),
});
export type NewJournalEntryPayload = z.infer<typeof newJournalEntrySchema>;

export const updateJournalEntrySchema = z.object({
  id: z.number().int().positive(),
  patch: newJournalEntrySchema.partial(),
});

export const newFiscalPeriodSchema = z.object({
  periodStart: ISO_DATE,
  periodEnd: ISO_DATE,
  label: z.string().trim().min(1).max(100),
});

export const companyCreateSchema = z.object({
  legalName: z.string().trim().min(1).max(300),
  fiscalYearEndMonth: z.number().int().min(1).max(12),
  fiscalYearEndDay: z.number().int().min(1).max(31),
  baseCurrency: z.string().trim().length(3),
  businessNumber: z.string().trim().max(20).nullable().optional(),
  businessType: z.string().trim().max(50).nullable().optional(),
  hstQuickMethodEnabled: z.boolean().optional(),
  hstQuickMethodRate: z.number().min(0).max(100).nullable().optional(),
  coaTemplateId: z.string().trim().min(1).nullable().optional(),
});

export const companyUpdateSchema = companyCreateSchema.omit({ coaTemplateId: true }).partial();

export const trialBalanceQuerySchema = z.object({ asOfDate: ISO_DATE });

export const generalLedgerQuerySchema = z.object({
  accountId: z.number().int().positive(),
  dateFrom: ISO_DATE,
  dateTo: ISO_DATE,
});

export const incomeStatementQuerySchema = z.object({
  periodStart: ISO_DATE,
  periodEnd: ISO_DATE,
  comparativeStart: ISO_DATE.nullable().optional(),
  comparativeEnd: ISO_DATE.nullable().optional(),
});

export const balanceSheetQuerySchema = z.object({
  asOfDate: ISO_DATE,
  comparativeDate: ISO_DATE.nullable().optional(),
});

export const gifiExportQuerySchema = z.object({ asOfDate: ISO_DATE });

export const projectionsQuerySchema = z.object({
  asOfDate: ISO_DATE,
  monthsOfHistory: z.number().int().min(1).max(24).optional(),
  monthsToProject: z.number().int().min(1).max(12).optional(),
});

export const hstSummaryQuerySchema = z.object({
  periodStart: ISO_DATE,
  periodEnd: ISO_DATE,
});

export const setManualHstSchema = z.object({
  lineId: z.number().int().positive(),
  manualHstCents: z.number().int().min(0).nullable(),
});

/** taxCode/manualHstCents are informational HST-tracking metadata, not part of the double-entry
 * structure (amounts, accounts, dates) — so this is allowed on a line regardless of whether its
 * parent entry is draft or posted, unlike journalUpdate which is draft-only. */
export const setLineTaxCodeSchema = z.object({
  lineId: z.number().int().positive(),
  taxCode: z.enum(TAX_CODES).nullable(),
});

export const newCategoryRuleSchema = z.object({
  pattern: z.string().trim().min(1).max(200),
  accountId: z.number().int().positive(),
  taxCode: z.enum(TAX_CODES).nullable().optional(),
  priority: z.number().int().default(0),
});

export const updateCategoryRuleSchema = z.object({
  id: z.number().int().positive(),
  patch: newCategoryRuleSchema.partial(),
});

const HST_FILING_FREQUENCIES = ['Monthly', 'Quarterly', 'Annually', 'None'] as const;

export const saveClientSchema = z.object({
  id: z.string().optional(),
  clientName: z.string().trim().min(1).max(200),
  phone: z.string().trim().max(50).nullable().optional().default(null),
  email: z.string().trim().max(200).nullable().optional().default(null),
  companyFilePath: z.string().nullable().optional().default(null),
  fiscalYearEndMonth: z.number().int().min(1).max(12),
  fiscalYearEndDay: z.number().int().min(1).max(31),
  hstFilingFrequency: z.enum(HST_FILING_FREQUENCIES),
  notes: z.string().max(2000).optional().default(''),
});

export const saveReminderSchema = z.object({
  id: z.string().optional(),
  clientId: z.string().nullable().optional().default(null),
  title: z.string().trim().min(1).max(200),
  dueDate: ISO_DATE,
  completed: z.boolean().optional().default(false),
  notes: z.string().max(2000).optional().default(''),
});

const PAY_TYPES = ['Hourly', 'Salary'] as const;

export const newEmployeeSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    province: z.string().trim().min(2).max(2).default('ON'),
    payType: z.enum(PAY_TYPES),
    hourlyRateCents: z.number().int().min(0).nullable().optional().default(null),
    annualSalaryCents: z.number().int().min(0).nullable().optional().default(null),
    payPeriodsPerYear: z.number().int().min(1).max(365).default(26),
    vacationPayRate: z.number().min(0).max(1).default(0.04),
    sinLastFour: z.string().trim().max(4).nullable().optional().default(null),
  })
  .refine((v) => (v.payType === 'Hourly' ? v.hourlyRateCents !== null : v.annualSalaryCents !== null), {
    message: 'Hourly employees need an hourly rate; salaried employees need an annual salary.',
  });

export const updateEmployeeSchema = z.object({
  id: z.number().int().positive(),
  patch: z.object({
    name: z.string().trim().min(1).max(200).optional(),
    province: z.string().trim().min(2).max(2).optional(),
    payType: z.enum(PAY_TYPES).optional(),
    hourlyRateCents: z.number().int().min(0).nullable().optional(),
    annualSalaryCents: z.number().int().min(0).nullable().optional(),
    payPeriodsPerYear: z.number().int().min(1).max(365).optional(),
    vacationPayRate: z.number().min(0).max(1).optional(),
    sinLastFour: z.string().trim().max(4).nullable().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const calculatePayrollRunSchema = z.object({
  employeeId: z.number().int().positive(),
  payPeriodStart: ISO_DATE,
  payPeriodEnd: ISO_DATE,
  payDate: ISO_DATE,
  regularHours: z.number().min(0).nullable().optional().default(null),
  overtimeHours: z.number().min(0).nullable().optional().default(null),
  overtimeMultiplier: z.number().min(1).max(5).optional(),
  incomeTaxCents: z.number().int().min(0).optional().default(0),
});

export const savePayrollRunSchema = calculatePayrollRunSchema;

export const postPayrollRunSchema = z.object({
  id: z.number().int().positive(),
  bankAccountId: z.number().int().positive(),
});

export const saveContactSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().max(200).nullable().optional().default(null),
  phone: z.string().trim().max(50).nullable().optional().default(null),
  address: z.string().trim().max(500).nullable().optional().default(null),
  notes: z.string().trim().max(2000).nullable().optional().default(null),
});

export const newBillSchema = z.object({
  vendorId: z.number().int().positive(),
  billDate: ISO_DATE,
  dueDate: ISO_DATE,
  categoryAccountId: z.number().int().positive(),
  amountCents: z.number().int().positive(),
  taxCode: z.enum(TAX_CODES).nullable().optional().default(null),
  manualHstCents: z.number().int().min(0).nullable().optional().default(null),
  memo: z.string().trim().max(500).nullable().optional().default(null),
});

export const payBillSchema = z.object({
  id: z.number().int().positive(),
  bankAccountId: z.number().int().positive(),
  paymentDate: ISO_DATE,
});

const APPOINTMENT_URGENCIES = ['urgent', 'normal', 'mild'] as const;
const TIME_OF_DAY = z.string().regex(/^\d{2}:\d{2}$/, 'Expected HH:MM');

export const saveAppointmentSchema = z.object({
  id: z.string().optional(),
  clientId: z.string().nullable().optional().default(null),
  title: z.string().trim().min(1).max(200),
  date: ISO_DATE,
  time: TIME_OF_DAY,
  durationMinutes: z.number().int().min(5).max(480).default(30),
  urgency: z.enum(APPOINTMENT_URGENCIES).default('normal'),
  notes: z.string().max(2000).optional().default(''),
  completed: z.boolean().optional().default(false),
  snoozedUntil: z.string().nullable().optional().default(null),
});

export const snoozeAppointmentSchema = z.object({
  id: z.string(),
  snoozedUntil: z.string().nullable(),
});
