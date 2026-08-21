/** A transaction lifted out of a statement, before it becomes an Entry. */
export interface RawTransaction {
  /** ISO date, YYYY-MM-DD. */
  date: string
  description: string
  /** Cents. Positive means money left the account (an expense). */
  amount: number
  /** Where this came from, for the review table. */
  sourceLine: string
  /** Set when the parser had to guess something the user should look at. */
  warning?: string
}

export interface ParseResult {
  transactions: RawTransaction[]
  /** Rows the parser saw but could not read, so nothing disappears silently. */
  skipped: { line: string; reason: string }[]
  /** Human-readable note about how the file was interpreted. */
  notes: string[]
  /** Columns the CSV parser settled on, so the UI can offer to change them. */
  layout?: CsvLayout
}

export interface CsvLayout {
  delimiter: string
  headerRow: string[] | null
  dateColumn: number
  descriptionColumns: number[]
  /** Single signed amount column, or -1 when debit/credit columns are used. */
  amountColumn: number
  debitColumn: number
  creditColumn: number
  /** True when a negative number in the amount column means money out. */
  negativeIsExpense: boolean
  /** Day-first (DD/MM) rather than month-first (MM/DD). */
  dayFirst: boolean
  firstDataRow: number
}

/** A transaction paired with everything the import screen needs to show. */
export interface ImportCandidate {
  id: string
  raw: RawTransaction
  categoryId: string
  confidence: number
  reason: string
  /** Set when an existing entry looks like the same transaction. */
  duplicateOf?: string
  selected: boolean
}
