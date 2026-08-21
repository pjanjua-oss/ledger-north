export type EntryKind = 'expense' | 'mileage' | 'perdiem'

export type PaymentMethod =
  | 'visa'
  | 'mastercard'
  | 'amex'
  | 'discover'
  | 'debit'
  | 'debit-visa'
  | 'credit-other'
  | 'personal-card'
  | 'company-card'
  | 'cash'
  | 'e-transfer'
  | 'cheque'
  | 'preauthorized'
  | 'other'

/**
 * `group` drives the optgroups in the picker. Card networks are listed
 * individually because a statement reconciles per card, not per "card".
 */
export const PAYMENT_METHODS: {
  id: PaymentMethod
  label: string
  group: 'Card' | 'Bank' | 'Other'
}[] = [
  { id: 'visa', label: 'Visa', group: 'Card' },
  { id: 'mastercard', label: 'Mastercard', group: 'Card' },
  { id: 'amex', label: 'American Express', group: 'Card' },
  { id: 'discover', label: 'Discover', group: 'Card' },
  { id: 'credit-other', label: 'Other credit card', group: 'Card' },
  { id: 'personal-card', label: 'Personal card', group: 'Card' },
  { id: 'company-card', label: 'Company card', group: 'Card' },

  { id: 'debit', label: 'Debit card', group: 'Bank' },
  { id: 'debit-visa', label: 'Visa Debit', group: 'Bank' },
  { id: 'e-transfer', label: 'Interac e-Transfer', group: 'Bank' },
  { id: 'preauthorized', label: 'Pre-authorized debit', group: 'Bank' },
  { id: 'cheque', label: 'Cheque', group: 'Bank' },

  { id: 'cash', label: 'Cash', group: 'Other' },
  { id: 'other', label: 'Other', group: 'Other' },
]

export const PAYMENT_METHOD_LABEL = new Map(
  PAYMENT_METHODS.map((method) => [method.id, method.label]),
)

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

export type CategoryGroup =
  | 'Travel'
  | 'Vehicle'
  | 'Operating'
  | 'People'
  | 'Household'
  | 'Other'

export interface Category {
  id: string
  label: string
  group: CategoryGroup
  /** CRA limits meals & entertainment to 50% for most businesses. */
  deductiblePct: number
  emoji: string
  builtIn: boolean
  archived?: boolean
  /**
   * Set on a subcategory, naming the category it sits under. Parents stay
   * selectable in their own right - "Utilities" is a perfectly good answer when
   * you do not care which utility it was.
   */
  parentId?: string
  /**
   * Household spending is tracked in the same ledger but is not a business
   * expense, so reports can separate the two and never claim the wrong thing.
   */
  scope: 'business' | 'personal'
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
  /** Category ids the user starred, shown first in the picker. */
  favoriteCategories: string[]
  /**
   * Where the wish list is sent. Defaults are baked into the build so a copy of
   * the app handed to someone else already knows where feedback goes.
   */
  feedbackEmail: string
  feedbackWhatsapp: string
  feedbackSms: string
  feedbackName: string
}
