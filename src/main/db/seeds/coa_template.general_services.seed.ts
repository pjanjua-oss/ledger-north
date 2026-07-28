import type { CoaTemplate } from './coaTemplateTypes';

export const GENERAL_SERVICES_TEMPLATE: CoaTemplate = {
  id: 'general_services',
  label: 'General / Professional Services',
  description: 'A general-purpose chart of accounts for a services-based business with no inventory.',
  accounts: [
    // Assets
    { code: '1000', name: 'Chequing Account', accountType: 'Asset', accountSubtype: 'Cash and Bank', gifiCode: '1000' },
    { code: '1005', name: 'Savings Account', accountType: 'Asset', accountSubtype: 'Cash and Bank', gifiCode: '1000' },
    { code: '1010', name: 'Petty Cash', accountType: 'Asset', accountSubtype: 'Cash and Bank', gifiCode: '1010' },
    { code: '1200', name: 'Accounts Receivable', accountType: 'Asset', accountSubtype: 'Current Asset', gifiCode: '1060' },
    { code: '1400', name: 'Prepaid Expenses', accountType: 'Asset', accountSubtype: 'Current Asset', gifiCode: '1200' },
    { code: '1700', name: 'Computer Equipment', accountType: 'Asset', accountSubtype: 'Capital Asset', gifiCode: '1780' },
    { code: '1701', name: 'Accumulated Depreciation - Computer Equipment', accountType: 'Asset', accountSubtype: 'Capital Asset', gifiCode: '1781' },
    { code: '1710', name: 'Furniture & Equipment', accountType: 'Asset', accountSubtype: 'Capital Asset', gifiCode: '1680' },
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
    { code: '4000', name: 'Service Revenue', accountType: 'Revenue', accountSubtype: 'Revenue', gifiCode: '8000' },
    { code: '4900', name: 'Interest Income', accountType: 'Revenue', accountSubtype: 'Revenue', gifiCode: '8230' },

    // Expenses
    { code: '5000', name: 'Advertising & Promotion', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8620' },
    { code: '5010', name: 'Bank Charges', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8690' },
    { code: '5015', name: 'Merchant / Credit Card Processing Fees', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8690' },
    { code: '5020', name: 'Insurance', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8790' },
    { code: '5030', name: 'Interest & Bank Charges - Long-Term Debt', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8810' },
    { code: '5040', name: 'Office Supplies & Expenses', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8811' },
    { code: '5045', name: 'Software & Subscriptions', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8811' },
    { code: '5050', name: 'Legal & Accounting Fees', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8860' },
    { code: '5060', name: 'Meals & Entertainment', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8871' },
    { code: '5070', name: 'Motor Vehicle Expenses', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { code: '5075', name: 'Vehicle Lease', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { code: '5080', name: 'Amortization Expense', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '8960' },
    { code: '5090', name: 'Rent / Lease', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9060' },
    { code: '5095', name: 'Property Tax', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9282' },
    { code: '5100', name: 'Salaries, Wages & Benefits', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9200' },
    { code: '5110', name: 'Subcontract Costs', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9220' },
    { code: '5120', name: 'Telephone', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9270' },
    { code: '5125', name: 'Utilities', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9270' },
    { code: '5130', name: 'Travel Expenses', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9280' },
    { code: '5140', name: 'Dues & Subscriptions', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9282' },
    { code: '5150', name: 'Training & Education', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9282' },
    { code: '5160', name: 'Charitable Donations', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9282' },
    { code: '5900', name: 'Other Operating Expenses', accountType: 'Expense', accountSubtype: 'Operating Expense', gifiCode: '9282' },
  ],
};
