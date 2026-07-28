import m0001 from './0001_init_company.sql?raw';
import m0002 from './0002_gifi_codes.sql?raw';
import m0003 from './0003_chart_of_accounts.sql?raw';
import m0004 from './0004_journal_entries.sql?raw';
import m0005 from './0005_fiscal_periods.sql?raw';
import m0006 from './0006_category_rules.sql?raw';
import m0007 from './0007_journal_line_tax_code.sql?raw';
import m0008 from './0008_manual_hst_cents.sql?raw';
import m0009 from './0009_payroll.sql?raw';
import m0010 from './0010_contacts_and_bills.sql?raw';
import m0011 from './0011_business_type_and_quick_method.sql?raw';

export interface Migration {
  version: number;
  name: string;
  sql: string;
}

export const MIGRATIONS: Migration[] = [
  { version: 1, name: 'init_company', sql: m0001 },
  { version: 2, name: 'gifi_codes', sql: m0002 },
  { version: 3, name: 'chart_of_accounts', sql: m0003 },
  { version: 4, name: 'journal_entries', sql: m0004 },
  { version: 5, name: 'fiscal_periods', sql: m0005 },
  { version: 6, name: 'category_rules', sql: m0006 },
  { version: 7, name: 'journal_line_tax_code', sql: m0007 },
  { version: 8, name: 'manual_hst_cents', sql: m0008 },
  { version: 9, name: 'payroll', sql: m0009 },
  { version: 10, name: 'contacts_and_bills', sql: m0010 },
  { version: 11, name: 'business_type_and_quick_method', sql: m0011 },
];
