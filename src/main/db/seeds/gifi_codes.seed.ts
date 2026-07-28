import type { AppDb } from '../schema';
import type { GifiStatementType } from '@shared/domain/types';

/**
 * A STARTER SET of commonly-used CRA GIFI codes — NOT the complete official CRA GIFI list
 * (which runs to 700+ codes). Covers the accounts a typical small/mid business needs to file
 * Schedule 100 (Balance Sheet) and Schedule 125 (Income Statement) on a T2 return. Accountants
 * should verify codes against the current CRA GIFI list before filing, and can add/edit codes
 * freely — this is a starting point, not an authoritative source.
 *
 * `is_custom = 0` marks these shipped rows so a future app update can safely refresh descriptions
 * here (see seedGifiCodes below) without ever touching or deleting a user-added code.
 */
export interface GifiCodeSeedRow {
  code: string;
  description: string;
  statementType: GifiStatementType;
  category: string;
}

export const GIFI_CODES_SEED: GifiCodeSeedRow[] = [
  // --- Balance Sheet: Assets ---
  { code: '1000', description: 'Cash', statementType: 'BalanceSheet', category: 'Current Asset' },
  { code: '1010', description: 'Petty cash', statementType: 'BalanceSheet', category: 'Current Asset' },
  { code: '1020', description: 'Bank accounts', statementType: 'BalanceSheet', category: 'Current Asset' },
  { code: '1060', description: 'Accounts receivable, trade', statementType: 'BalanceSheet', category: 'Current Asset' },
  { code: '1080', description: 'Allowance for doubtful accounts', statementType: 'BalanceSheet', category: 'Current Asset' },
  { code: '1120', description: 'Other receivables', statementType: 'BalanceSheet', category: 'Current Asset' },
  { code: '1180', description: 'Inventory', statementType: 'BalanceSheet', category: 'Current Asset' },
  { code: '1200', description: 'Prepaid expenses', statementType: 'BalanceSheet', category: 'Current Asset' },
  { code: '1240', description: 'Short-term investments', statementType: 'BalanceSheet', category: 'Current Asset' },
  { code: '1460', description: 'Long-term investments', statementType: 'BalanceSheet', category: 'Capital Asset' },
  { code: '1580', description: 'Land', statementType: 'BalanceSheet', category: 'Capital Asset' },
  { code: '1600', description: 'Buildings', statementType: 'BalanceSheet', category: 'Capital Asset' },
  { code: '1620', description: 'Accumulated depreciation, buildings', statementType: 'BalanceSheet', category: 'Capital Asset' },
  { code: '1680', description: 'Machinery, equipment, furniture and fixtures', statementType: 'BalanceSheet', category: 'Capital Asset' },
  { code: '1700', description: 'Accumulated depreciation, machinery and equipment', statementType: 'BalanceSheet', category: 'Capital Asset' },
  { code: '1740', description: 'Motor vehicles', statementType: 'BalanceSheet', category: 'Capital Asset' },
  { code: '1741', description: 'Accumulated depreciation, motor vehicles', statementType: 'BalanceSheet', category: 'Capital Asset' },
  { code: '1780', description: 'Computer equipment and software', statementType: 'BalanceSheet', category: 'Capital Asset' },
  { code: '1781', description: 'Accumulated depreciation, computer equipment and software', statementType: 'BalanceSheet', category: 'Capital Asset' },
  { code: '1800', description: 'Goodwill', statementType: 'BalanceSheet', category: 'Intangible Asset' },
  { code: '1840', description: 'Other intangible assets', statementType: 'BalanceSheet', category: 'Intangible Asset' },

  // --- Balance Sheet: Liabilities ---
  { code: '2020', description: 'Bank indebtedness / operating line of credit', statementType: 'BalanceSheet', category: 'Current Liability' },
  { code: '2100', description: 'Accounts payable, trade', statementType: 'BalanceSheet', category: 'Current Liability' },
  { code: '2200', description: 'Income taxes payable', statementType: 'BalanceSheet', category: 'Current Liability' },
  { code: '2280', description: 'GST/HST and other taxes payable', statementType: 'BalanceSheet', category: 'Current Liability' },
  { code: '2300', description: 'Wages and payroll remittances payable', statementType: 'BalanceSheet', category: 'Current Liability' },
  { code: '2320', description: 'Current portion of long-term debt', statementType: 'BalanceSheet', category: 'Current Liability' },
  { code: '2500', description: 'Long-term debt', statementType: 'BalanceSheet', category: 'Long-Term Liability' },
  { code: '2680', description: 'Deferred income taxes', statementType: 'BalanceSheet', category: 'Long-Term Liability' },
  { code: '2700', description: 'Due to shareholders / related parties', statementType: 'BalanceSheet', category: 'Long-Term Liability' },

  // --- Balance Sheet: Equity ---
  { code: '3000', description: 'Common shares', statementType: 'BalanceSheet', category: 'Share Capital' },
  { code: '3100', description: 'Preferred shares', statementType: 'BalanceSheet', category: 'Share Capital' },
  { code: '3300', description: 'Contributed surplus', statementType: 'BalanceSheet', category: 'Equity' },
  { code: '3450', description: "Owner's / partners' capital", statementType: 'BalanceSheet', category: 'Equity' },
  { code: '3620', description: 'Retained earnings / deficit', statementType: 'BalanceSheet', category: 'Equity' },

  // --- Income Statement: Revenue ---
  { code: '8000', description: 'Sales of goods and services', statementType: 'IncomeStatement', category: 'Revenue' },
  { code: '8089', description: 'Total sales of goods and services', statementType: 'IncomeStatement', category: 'Revenue' },
  { code: '8093', description: 'Rental income', statementType: 'IncomeStatement', category: 'Revenue' },
  { code: '8230', description: 'Interest income', statementType: 'IncomeStatement', category: 'Revenue' },
  { code: '8290', description: 'Other revenue', statementType: 'IncomeStatement', category: 'Revenue' },

  // --- Income Statement: Cost of Sales ---
  { code: '8320', description: 'Opening inventory', statementType: 'IncomeStatement', category: 'Cost of Sales' },
  { code: '8340', description: 'Purchases / cost of materials', statementType: 'IncomeStatement', category: 'Cost of Sales' },
  { code: '8450', description: 'Direct labour', statementType: 'IncomeStatement', category: 'Cost of Sales' },
  { code: '8460', description: 'Closing inventory', statementType: 'IncomeStatement', category: 'Cost of Sales' },
  { code: '8518', description: 'Total cost of sales', statementType: 'IncomeStatement', category: 'Cost of Sales' },

  // --- Income Statement: Operating Expenses ---
  { code: '8620', description: 'Advertising and promotion', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '8670', description: 'Bad debts', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '8690', description: 'Bank charges', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '8710', description: 'Business taxes and licenses', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '8760', description: 'Delivery and freight', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '8790', description: 'Insurance', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '8810', description: 'Interest and bank charges, long-term debt', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '8811', description: 'Office supplies and expenses', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '8860', description: 'Legal, accounting and other professional fees', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '8871', description: 'Meals and entertainment', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '8910', description: 'Motor vehicle expenses', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '8960', description: 'Amortization / depreciation', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '9060', description: 'Rent', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '9180', description: 'Repairs and maintenance', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '9200', description: 'Salaries, wages and benefits', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '9220', description: 'Subcontract costs', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '9270', description: 'Telephone and utilities', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '9280', description: 'Travel expenses', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '9282', description: 'Other operating expenses', statementType: 'IncomeStatement', category: 'Operating Expense' },
  { code: '9367', description: 'Total operating expenses', statementType: 'IncomeStatement', category: 'Operating Expense' },

  // --- Income Statement: Net Income ---
  { code: '9999', description: 'Net income / loss', statementType: 'IncomeStatement', category: 'Net Income' },
];

/** Inserts the starter set, refreshing shipped (is_custom = 0) rows on upgrade without ever touching user-added codes. */
export async function seedGifiCodes(db: AppDb): Promise<void> {
  for (const row of GIFI_CODES_SEED) {
    await db
      .insertInto('gifiCodes')
      .values({
        code: row.code,
        description: row.description,
        statementType: row.statementType,
        category: row.category,
        isCustom: 0,
      })
      .onConflict((oc) =>
        oc.column('code').doUpdateSet({
          description: row.description,
          statementType: row.statementType,
          category: row.category,
        }).where('isCustom', '=', 0),
      )
      .execute();
  }
}
