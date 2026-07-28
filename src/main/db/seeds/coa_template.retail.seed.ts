import type { CoaTemplate } from './coaTemplateTypes';

export const RETAIL_TEMPLATE: CoaTemplate = {
  id: 'retail',
  label: 'Retail',
  description: 'Adds inventory and cost-of-sales accounts on top of the general chart of accounts, for a business that buys and resells goods.',
  accounts: [
    // Assets
    { code: '1000', name: 'Chequing Account', accountType: 'Asset', accountSubtype: 'Cash and Bank', gifiCode: '1000' },
    { code: '1005', name: 'Savings Account', accountType: 'Asset', accountSubtype: 'Cash and Bank', gifiCode: '1000' },
    { code: '1010', name: 'Petty Cash', accountType: 'Asset', accountSubtype: 'Cash and Bank', gifiCode: '1010' },
    { code: '1200', name: 'Accounts Receivable', accountType: 'Asset', accountSubtype: 'Current Asset', gifiCode: '1060' },
    { code: '1300', name: 'Inventory', accountType: 'Asset', accountSubtype: 'Current Asset', gifiCode: '1180' },
    { code: '1400', name: 'Prepaid Expenses', accountType: 'Asset', accountSubtype: 'Current Asset', gifiCode: '1200' },
    { code: '1700', name: 'Computer Equipment', accountType: 'Asset', accountSubtype: 'Capital Asset', gifiCode: '1780' },
    { code: '1701', name: 'Accumulated Depreciation - Computer Equipment', accountType: 'Asset', accountSubtype: 'Capital Asset', gifiCode: '1781' },
    { code: '1710', name: 'Furniture, Fixtures & Store Equipment', accountType: 'Asset', accountSubtype: 'Capital Asset', gifiCode: '1680' },
    { code: '1711', name: 'Accumulated Depreciation - Furniture & Equipment', accountType: 'Asset', accountSubtype: 'Capital Asset', gifiCode: '1700' },

    // Liabilities
    { code: '2100', name: 'Accounts Payable', accountType: 'Liability', accountSubtype: 'Current Liability', gifiCode: '2100' },
    { code: '2200', name: 'Income Taxes Payable', accountType: 'Liability', accountSubtype: 'Current Liability', gifiCode: '2200' },
    { code: '2280', name: 'GST/HST Payable', accountType: 'Liability', accountSubtype: 'Current Liability', gifiCode: '2280' },
    { code: '2300', name: 'Payroll Remittances Payable', accountType: 'Liability', accountSubtype: 'Current Liability', gifiCode: '2300' },
    { code: '2500', name: 'Long-Term Debt', accountType: 'Liability', accountSubtype: 'Long-Term Liability', gifiCode: '2500' },
    { code: '2700', name: 'Due to Shareholder', accountType: 'Liability', accountSubtype: 'Long-Term Liability', gifiCode: '2700' },
    { code: '2050', name: 'Visa', accountType: 'Liability', accountSubtype: 'Credit Card', gifiCode: '2020' },
    { code: '2060', name: 'Mastercard', accountType: 'Liability', accountSubtype: 'Credit Card', gifiCode: '2020' },

    // Equity
    { code: '3000', name: 'Common Shares', accountType: 'Equity', accountSubtype: 'Share Capital', gifiCode: '3000' },
    { code: '3620', name: 'Retained Earnings', accountType: 'Equity', accountSubtype: 'Equity', gifiCode: '3620' },

    // Revenue
    { code: '4000', name: 'Sales Revenue', accountType: 'Revenue', accountSubtype: 'Revenue', gifiCode: '8000' },
    { code: '4100', name: 'Sales Returns & Allowances', accountType: 'Revenue', accountSubtype: 'Revenue', gifiCode: '8000' },
    { code: '4900', name: 'Interest Income', accountType: 'Revenue', accountSubtype: 'Revenue', gifiCode: '8230' },

    // Cost of Sales
    { code: '5000', name: 'Purchases', accountType: 'Expense', accountSubtype: 'Cost of Sales', gifiCode: '8340' },
    { code: '5010', name: 'Freight & Duty on Purchases', accountType: 'Expense', accountSubtype: 'Cost of Sales', gifiCode: '8340' },
    { code: '5090', name: 'Cost of Goods Sold', accountType: 'Expense', accountSubtype: 'Cost of Sales', gifiCode: '8518' },

    // Operating Expenses
    { code: '6000', name: 'Advertising & Promotion', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8620' },
    { code: '6010', name: 'Bank Charges', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8690' },
    { code: '6015', name: 'Merchant / Credit Card Processing Fees', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8690' },
    { code: '6020', name: 'Insurance', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8790' },
    { code: '6030', name: 'Interest & Bank Charges - Long-Term Debt', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8810' },
    { code: '6040', name: 'Office Supplies & Expenses', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8811' },
    { code: '6045', name: 'Software & Subscriptions', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8811' },
    { code: '6050', name: 'Legal & Accounting Fees', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8860' },
    { code: '6070', name: 'Amortization Expense', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8960' },
    { code: '6080', name: 'Rent / Lease', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9060' },
    { code: '6085', name: 'Property Tax', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9282' },
    { code: '6090', name: 'Repairs & Maintenance', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9180' },
    { code: '6100', name: 'Salaries, Wages & Benefits', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9200' },
    { code: '6110', name: 'Motor Vehicle Expenses', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { code: '6115', name: 'Vehicle Lease', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { code: '6120', name: 'Telephone', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9270' },
    { code: '6125', name: 'Utilities', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9270' },
    { code: '6130', name: 'Dues & Subscriptions', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9282' },
    { code: '6140', name: 'Training & Education', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9282' },
    { code: '6150', name: 'Charitable Donations', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9282' },
    { code: '6900', name: 'Other Operating Expenses', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9282' },
  ],
};
