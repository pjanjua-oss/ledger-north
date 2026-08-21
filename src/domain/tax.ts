/**
 * Canadian sales tax split.
 *
 * Only the GST / HST / QST portion of a purchase is recoverable as an input tax
 * credit; provincial PST / RST is a cost of the expense. Rates below are the
 * rates in force as of the 2025-04-01 Nova Scotia reduction - they are editable
 * per entry, so an out-of-date default never silently corrupts a record.
 */
export interface TaxProfile {
  code: string
  name: string
  /** GST or HST rate, as a decimal. */
  gstHst: number
  /** Provincial retail tax, as a decimal. */
  pst: number
  pstLabel: string
  /** QST is recoverable by registrants; PST / RST is not. */
  pstRecoverable: boolean
}

export const TAX_PROFILES: TaxProfile[] = [
  { code: 'AB', name: 'Alberta', gstHst: 0.05, pst: 0, pstLabel: '', pstRecoverable: false },
  { code: 'BC', name: 'British Columbia', gstHst: 0.05, pst: 0.07, pstLabel: 'PST', pstRecoverable: false },
  { code: 'MB', name: 'Manitoba', gstHst: 0.05, pst: 0.07, pstLabel: 'RST', pstRecoverable: false },
  { code: 'NB', name: 'New Brunswick', gstHst: 0.15, pst: 0, pstLabel: '', pstRecoverable: false },
  { code: 'NL', name: 'Newfoundland and Labrador', gstHst: 0.15, pst: 0, pstLabel: '', pstRecoverable: false },
  { code: 'NS', name: 'Nova Scotia', gstHst: 0.14, pst: 0, pstLabel: '', pstRecoverable: false },
  { code: 'NT', name: 'Northwest Territories', gstHst: 0.05, pst: 0, pstLabel: '', pstRecoverable: false },
  { code: 'NU', name: 'Nunavut', gstHst: 0.05, pst: 0, pstLabel: '', pstRecoverable: false },
  { code: 'ON', name: 'Ontario', gstHst: 0.13, pst: 0, pstLabel: '', pstRecoverable: false },
  { code: 'PE', name: 'Prince Edward Island', gstHst: 0.15, pst: 0, pstLabel: '', pstRecoverable: false },
  { code: 'QC', name: 'Quebec', gstHst: 0.05, pst: 0.09975, pstLabel: 'QST', pstRecoverable: true },
  { code: 'SK', name: 'Saskatchewan', gstHst: 0.05, pst: 0.06, pstLabel: 'PST', pstRecoverable: false },
  { code: 'YT', name: 'Yukon', gstHst: 0.05, pst: 0, pstLabel: '', pstRecoverable: false },
]

export function taxProfile(code: string): TaxProfile {
  return TAX_PROFILES.find((p) => p.code === code) ?? TAX_PROFILES[8]
}

export interface TaxSplit {
  total: number
  net: number
  taxRecoverable: number
  taxOther: number
}

/**
 * Split an amount into net / recoverable tax / other tax.
 *
 * `enteredAs: 'included'` treats `amount` as the till total (the usual case when
 * you are looking at a receipt); `'excluded'` treats it as the pre-tax price.
 * Rounding is done on the tax components and the remainder is assigned to net so
 * the parts always add back up to the total exactly.
 */
export function splitTax(
  amountCents: number,
  profile: TaxProfile,
  enteredAs: 'included' | 'excluded',
  taxable = true,
): TaxSplit {
  if (!taxable || amountCents === 0) {
    return { total: amountCents, net: amountCents, taxRecoverable: 0, taxOther: 0 }
  }

  const gstRate = profile.gstHst
  const pstRate = profile.pst
  // Quebec applies QST to the pre-GST price, same as every other province's PST.
  const base =
    enteredAs === 'included'
      ? Math.round(amountCents / (1 + gstRate + pstRate))
      : amountCents

  const gst = Math.round(base * gstRate)
  const pst = Math.round(base * pstRate)
  const total = enteredAs === 'included' ? amountCents : base + gst + pst

  const recoverable = gst + (profile.pstRecoverable ? pst : 0)
  const other = profile.pstRecoverable ? 0 : pst

  return { total, net: total - recoverable - other, taxRecoverable: recoverable, taxOther: other }
}
