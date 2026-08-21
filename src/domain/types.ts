export type EntryKind = 'expense' | 'mileage' | 'perdiem'

export type PaymentMethod =
  | 'personal-card'
  | 'company-card'
  | 'cash'
  | 'debit'
  | 'e-transfer'
  | 'other'

export const PAYMENT_METHODS: { id: PaymentMethod; label: string }[] = [
  { id: 'personal-card', label: 'Personal card' },
  { id: 'company-card', label: 'Company card' },
  { id: 'debit', label: 'Debit' },
  { id: 'cash', label: 'Cash' },
  { id: 'e-transfer', label: 'e-Transfer' },
  { id: 'other', label: 'Other' },
]

/** All money is stored in whole cents to keep arithmetic exact. */
export interface Entry {
  id: string
  kind: EntryKind
  /** ISO date, YYYY-MM-DD, local calendar day the expense happened. */
  date: string
  merchant: string
  note: string
  categoryId: string
  /** How the category was chosen - drives the "learn from me" behaviour. */
  categorySource: 'auto' | 'manual'
  paymentMethod: PaymentMethod
  province: string
  /** Gross amount paid, cents. */
  total: number
  /** GST / HST / QST portion, cents. Claimable as an ITC by a registrant. */
  taxRecoverable: number
  /** PST / RST portion, cents. Not claimable - part of the expense. */
  taxOther: number
  /** total - taxRecoverable - taxOther, cents. */
  net: number
  billable: boolean
  reimbursed: boolean
  receiptId?: string
  /** Mileage entries only. */
  mileage?: { km: number; ratePerKm: number; from: string; to: string }
  /** Per diem entries only. */
  perDiem?: { days: number; ratePerDay: number }
  createdAt: number
  updatedAt: number
}

export interface Receipt {
  id: string
  blob: Blob
  type: string
  addedAt: number
}

export interface Category {
  id: string
  label: string
  group: 'Travel' | 'Vehicle' | 'Operating' | 'People' | 'Other'
  /** CRA limits meals & entertainment to 50% for most businesses. */
  deductiblePct: number
  emoji: string
  builtIn: boolean
  archived?: boolean
}

/** A merchant fingerprint the app has learned from the user's own corrections. */
export interface LearnedRule {
  key: string
  categoryId: string
  hits: number
  updatedAt: number
}

export interface Settings {
  province: string
  gstRegistrant: boolean
  taxEnteredAs: 'included' | 'excluded'
  mileageRatePerKm: number
  mileageRateTier2: number
  mileageTierThresholdKm: number
  perDiemRate: number
  preparerName: string
  businessName: string
  autoCategorize: boolean
}
