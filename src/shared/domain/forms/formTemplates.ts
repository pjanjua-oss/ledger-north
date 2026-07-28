export type FormFieldType = 'text' | 'checkbox' | 'longtext';

export interface FormField {
  name: string;
  label: string;
  type: FormFieldType;
}

/** A table of fillable cells. If `rowLabels` is given, the first column is those fixed labels
 * (not fillable) and every other column gets one fillable field per row — the common shape for
 * an expense category list ("Fuel: $____"). Without `rowLabels`, every cell in `rows` blank rows
 * is fillable — for open-ended lists like dependants or capital improvements. */
export interface FormTable {
  columns: string[];
  rowLabels?: string[];
  rows?: number;
}

export interface FormSection {
  title: string;
  fields?: FormField[];
  table?: FormTable;
}

export interface FormTemplate {
  id: string;
  title: string;
  description: string;
  sections: FormSection[];
}

export const FORM_TEMPLATES: FormTemplate[] = [
  {
    id: 'new_client_intake',
    title: 'New Client Basic Information Intake',
    description: 'Personal details, dependants, banking, and a documents checklist for onboarding a new personal tax client.',
    sections: [
      {
        title: 'Personal Information',
        fields: [
          { name: 'fullLegalName', label: 'Full Legal Name', type: 'text' },
          { name: 'dateOfBirth', label: 'Date of Birth', type: 'text' },
          { name: 'sin', label: 'Social Insurance Number', type: 'text' },
          { name: 'maritalStatus', label: 'Marital Status', type: 'text' },
          { name: 'phone', label: 'Phone', type: 'text' },
          { name: 'email', label: 'Email', type: 'text' },
          { name: 'address', label: 'Mailing Address', type: 'text' },
        ],
      },
      {
        title: 'Spouse / Partner Information (if applicable)',
        fields: [
          { name: 'spouseName', label: 'Full Legal Name', type: 'text' },
          { name: 'spouseDob', label: 'Date of Birth', type: 'text' },
          { name: 'spouseSin', label: 'Social Insurance Number', type: 'text' },
        ],
      },
      {
        title: 'Dependants',
        table: { columns: ['Name', 'Date of Birth', 'Relationship', 'Net Income'], rows: 4 },
      },
      {
        title: 'Employment',
        fields: [
          { name: 'employerName', label: 'Employer Name', type: 'text' },
          { name: 'occupation', label: 'Occupation', type: 'text' },
        ],
      },
      {
        title: 'Direct Deposit Banking Information',
        fields: [
          { name: 'bankName', label: 'Bank Name', type: 'text' },
          { name: 'transitNumber', label: 'Transit Number', type: 'text' },
          { name: 'institutionNumber', label: 'Institution Number', type: 'text' },
          { name: 'accountNumber', label: 'Account Number', type: 'text' },
        ],
      },
      {
        title: 'Prior Accountant & CRA Authorization',
        fields: [
          { name: 'previousAccountant', label: 'Previous Accountant (name / contact)', type: 'text' },
          { name: 'authorizeRepresentative', label: 'Authorize this firm as your CRA representative (AUT-01 / T1013)', type: 'checkbox' },
        ],
      },
      {
        title: 'Documents Checklist (check all that you are providing)',
        fields: [
          { name: 'docT4', label: 'T4 — Employment Income', type: 'checkbox' },
          { name: 'docT4a', label: 'T4A — Other Income / Pension', type: 'checkbox' },
          { name: 'docT5', label: 'T5 — Investment Income', type: 'checkbox' },
          { name: 'docT3', label: 'T3 — Trust Income', type: 'checkbox' },
          { name: 'docRrsp', label: 'RRSP Contribution Receipts', type: 'checkbox' },
          { name: 'docMedical', label: 'Medical Expense Receipts', type: 'checkbox' },
          { name: 'docDonations', label: 'Charitable Donation Receipts', type: 'checkbox' },
          { name: 'docTuition', label: 'T2202 — Tuition', type: 'checkbox' },
          { name: 'docChildcare', label: 'Childcare Receipts', type: 'checkbox' },
          { name: 'docOther', label: 'Other (specify in notes)', type: 'checkbox' },
        ],
      },
    ],
  },
  {
    id: 'client_engagement',
    title: 'Client Intake / Engagement Form',
    description: 'Client type, services requested, and engagement authorization to start a new working relationship.',
    sections: [
      {
        title: 'Client Type',
        fields: [
          { name: 'typeIndividual', label: 'Individual', type: 'checkbox' },
          { name: 'typeSoleProp', label: 'Sole Proprietor', type: 'checkbox' },
          { name: 'typeCorporation', label: 'Corporation', type: 'checkbox' },
          { name: 'typePartnership', label: 'Partnership', type: 'checkbox' },
        ],
      },
      {
        title: 'Services Requested',
        fields: [
          { name: 'svcT1', label: 'Personal Tax Return (T1)', type: 'checkbox' },
          { name: 'svcT2', label: 'Corporate Tax Return (T2)', type: 'checkbox' },
          { name: 'svcBookkeeping', label: 'Bookkeeping', type: 'checkbox' },
          { name: 'svcPayroll', label: 'Payroll', type: 'checkbox' },
          { name: 'svcHst', label: 'GST/HST Filing', type: 'checkbox' },
          { name: 'svcFinancials', label: 'Financial Statements', type: 'checkbox' },
          { name: 'svcOther', label: 'Other (specify below)', type: 'checkbox' },
        ],
      },
      {
        title: 'Contact Preferences',
        fields: [
          { name: 'preferredContact', label: 'Preferred Contact Method', type: 'text' },
          { name: 'bestTimeToReach', label: 'Best Time to Reach You', type: 'text' },
        ],
      },
      {
        title: 'Fee Arrangement Notes',
        fields: [{ name: 'feeNotes', label: 'Notes', type: 'longtext' }],
      },
      {
        title: 'Authorization',
        fields: [
          { name: 'clientSignature', label: 'Client Signature', type: 'text' },
          { name: 'signatureDate', label: 'Date', type: 'text' },
        ],
      },
    ],
  },
  {
    id: 'rental_property_expense',
    title: 'Investment / Rental Property Expense Sheet (T1 — Form T776)',
    description: 'Organizes rental income and expenses by the same categories as CRA Form T776, ready to hand to your accountant.',
    sections: [
      {
        title: 'Property Information',
        fields: [
          { name: 'propertyAddress', label: 'Property Address', type: 'text' },
          { name: 'ownershipPercent', label: 'Your Ownership %', type: 'text' },
          { name: 'numberOfUnits', label: 'Number of Units', type: 'text' },
          { name: 'propertyType', label: 'Property Type (residential / commercial)', type: 'text' },
        ],
      },
      {
        title: 'Rental Income',
        fields: [
          { name: 'grossRents', label: 'Gross Rents Received', type: 'text' },
          { name: 'otherIncome', label: 'Other Related Income', type: 'text' },
        ],
      },
      {
        title: 'Current Expenses (T776 categories)',
        table: {
          columns: ['Category', 'Amount'],
          rowLabels: [
            'Advertising',
            'Insurance',
            'Interest & Bank Charges',
            'Office Expenses',
            'Professional Fees',
            'Management & Administration Fees',
            'Repairs & Maintenance',
            'Salaries, Wages & Benefits',
            'Property Taxes',
            'Travel',
            'Utilities',
            'Motor Vehicle Expenses',
            'Other Expenses',
          ],
        },
      },
      {
        title: 'Capital Improvements (separate from repairs)',
        table: { columns: ['Description', 'Amount'], rows: 4 },
      },
    ],
  },
  {
    id: 'uber_driver_expense',
    title: 'Uber / Rideshare Driver Expense Sheet',
    description: 'Income and vehicle expense categories for rideshare drivers filing a T1 with self-employment income.',
    sections: [
      {
        title: 'Period & Platform',
        fields: [
          { name: 'periodCovered', label: 'Period Covered', type: 'text' },
          { name: 'platforms', label: 'Platform(s) Driven For (Uber, Lyft, etc.)', type: 'text' },
        ],
      },
      {
        title: 'Vehicle Information',
        fields: [
          { name: 'vehicleInfo', label: 'Vehicle Make / Model / Year', type: 'text' },
          { name: 'businessUsePercent', label: 'Business Use %', type: 'text' },
        ],
      },
      {
        title: 'Income',
        fields: [
          { name: 'grossFares', label: 'Total Gross Fares / Trip Income (from platform tax summary)', type: 'text' },
          { name: 'platformFees', label: 'Platform Fees Already Deducted', type: 'text' },
        ],
      },
      {
        title: 'Vehicle & Other Expenses',
        table: {
          columns: ['Category', 'Amount'],
          rowLabels: [
            'Fuel',
            'Vehicle Insurance',
            'Lease / Loan Interest',
            'Maintenance & Repairs',
            'Car Washes',
            'Parking & Tolls (407 / Highway)',
            'Phone / Data Plan',
            'Supplies (water, mints, etc.)',
            'Other',
          ],
        },
      },
      {
        title: 'Kilometre Log',
        fields: [
          { name: 'totalKm', label: 'Total KM Driven (period)', type: 'text' },
          { name: 'businessKm', label: 'Business KM Driven (period)', type: 'text' },
        ],
      },
    ],
  },
  {
    id: 'truck_driver_expense',
    title: 'Truck Driver Expense Sheet',
    description: 'Income and expense categories for owner-operator / long-haul truck drivers filing a T1 with self-employment income.',
    sections: [
      {
        title: 'Period & Truck Information',
        fields: [
          { name: 'periodCovered', label: 'Period Covered', type: 'text' },
          { name: 'truckInfo', label: 'Truck Make / Model / Year / Unit #', type: 'text' },
        ],
      },
      {
        title: 'Income',
        fields: [{ name: 'grossFreightIncome', label: 'Gross Freight Income', type: 'text' }],
      },
      {
        title: 'Expenses',
        table: {
          columns: ['Category', 'Amount'],
          rowLabels: [
            'Fuel',
            'Truck Insurance',
            'Lease / Loan Payments',
            'Repairs & Maintenance',
            'Tires',
            'Permits & Licences (IFTA / IRP)',
            'Tolls & Scales',
            'Truck Washes',
            'Lodging',
            'ELD / Log Device Subscription',
            'Cell Phone',
            'Other',
          ],
        },
      },
      {
        title: 'Meals While Away From Home',
        fields: [
          { name: 'daysAway', label: 'Number of Days Away From Home', type: 'text' },
          { name: 'mealMethod', label: 'Meal Claim Method (simplified / detailed receipts)', type: 'text' },
        ],
      },
    ],
  },
];

export function getFormTemplate(id: string): FormTemplate | undefined {
  return FORM_TEMPLATES.find((f) => f.id === id);
}
