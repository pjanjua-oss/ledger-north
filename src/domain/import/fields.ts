/**
 * Field-level parsing shared by the CSV and PDF importers.
 *
 * Bank exports are not a format so much as a family of habits, so everything
 * here is tolerant and reports what it assumed rather than throwing.
 */

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
  janv: 1, fevr: 2, mars: 3, avr: 4, mai: 5, juin: 6,
  juil: 7, aout: 8, sept: 9, octo: 10, nove: 11, dece: 12,
}

function iso(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  // Two-digit years: a bank statement is never from the 1900s in practice, but
  // it is also never from the future by more than a rollover.
  const full = year < 100 ? (year > 70 ? 1900 + year : 2000 + year) : year
  if (full < 1980 || full > 2100) return null
  const date = new Date(Date.UTC(full, month - 1, day))
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return `${full}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export interface DateOptions {
  /** Prefer DD/MM over MM/DD when the value is ambiguous. */
  dayFirst?: boolean
  /** Used when the text carries a month and day but no year. */
  defaultYear?: number
}

export function parseDate(input: string, options: DateOptions = {}): string | null {
  const text = input
    .trim()
    .toLowerCase()
    // A period between digits is a separator (03.08.2026); elsewhere it is the
    // full stop in an abbreviated month ("aug."), which should just go.
    .replace(/(\d)\.(?=\d)/g, '$1/')
    .replace(/\./g, '')
  if (!text) return null

  // 2026-08-21 or 2026/08/21
  const isoMatch = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/)
  if (isoMatch) return iso(+isoMatch[1], +isoMatch[2], +isoMatch[3])

  // 20260821, written unseparated by BMO among others. Anchored to a plausible
  // century so account and reference numbers cannot masquerade as dates.
  const packed = text.match(/^((?:19|20)\d{2})(\d{2})(\d{2})$/)
  if (packed) return iso(+packed[1], +packed[2], +packed[3])

  // 21/08/2026, 08/21/26, 21-08-2026
  const numeric = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/)
  if (numeric) {
    const [, a, b, y] = numeric
    const first = +a
    const second = +b
    // A value above 12 can only be the day, whatever the file claims.
    if (first > 12) return iso(+y, second, first)
    if (second > 12) return iso(+y, first, second)
    return options.dayFirst ? iso(+y, second, first) : iso(+y, first, second)
  }

  // "aug 21 2026", "21 aug 2026", "aug 21" (year from the statement)
  const named = text.match(/^([a-zéû]{3,5})\s*(\d{1,2})(?:,?\s*(\d{2,4}))?$/)
  if (named) {
    const month = MONTHS[named[1].slice(0, 4)] ?? MONTHS[named[1].slice(0, 3)]
    if (month) return iso(named[3] ? +named[3] : (options.defaultYear ?? 0), month, +named[2])
  }
  const namedDayFirst = text.match(/^(\d{1,2})\s*([a-zéû]{3,5})\.?(?:,?\s*(\d{2,4}))?$/)
  if (namedDayFirst) {
    const month = MONTHS[namedDayFirst[2].slice(0, 4)] ?? MONTHS[namedDayFirst[2].slice(0, 3)]
    if (month) {
      return iso(namedDayFirst[3] ? +namedDayFirst[3] : (options.defaultYear ?? 0), month, +namedDayFirst[1])
    }
  }

  return null
}

/** True when the text is plausibly a date, used for column detection. */
export function looksLikeDate(input: string): boolean {
  return parseDate(input, { defaultYear: 2000 }) !== null
}

/**
 * Parse a money value to cents.
 *
 * Handles $ and thousands separators, accounting parentheses for negatives,
 * trailing minus signs, CR/DR suffixes, and the comma-decimal convention used
 * on French-language statements.
 */
export function parseAmount(input: string): number | null {
  let text = input.trim()
  if (!text) return null

  let sign = 1
  if (/^\(.*\)$/.test(text)) {
    sign = -1
    text = text.slice(1, -1)
  }
  if (/-\s*$/.test(text)) {
    sign = -1
    text = text.replace(/-\s*$/, '')
  }
  if (/\bcr\b/i.test(text)) sign = -sign
  text = text.replace(/\b[cd]r\b/gi, '')

  text = text.replace(/[$ \s]/g, '').replace(/(cad|usd)/gi, '')
  if (!text) return null

  if (text.startsWith('-')) {
    sign = -sign
    text = text.slice(1)
  } else if (text.startsWith('+')) {
    text = text.slice(1)
  }

  // "1 234,56" and "1.234,56" both mean the same as "1,234.56". Decide by
  // which separator appears last.
  const lastComma = text.lastIndexOf(',')
  const lastDot = text.lastIndexOf('.')
  if (lastComma > lastDot) {
    text = text.replace(/\./g, '').replace(',', '.')
  } else {
    text = text.replace(/,/g, '')
  }

  if (!/^\d*\.?\d*$/.test(text) || text === '' || text === '.') return null

  const value = Number(text)
  if (!Number.isFinite(value)) return null
  return Math.round(value * 100) * sign
}

export function looksLikeAmount(input: string): boolean {
  const text = input.trim()
  if (!text) return false
  // Require a digit, and reject long digit strings that are really account or
  // reference numbers rather than money.
  if (!/\d/.test(text)) return false
  if (/^\d{7,}$/.test(text.replace(/[\s-]/g, ''))) return false
  return parseAmount(text) !== null
}

/** Collapse the whitespace and terminal noise banks leave in descriptions. */
export function tidyDescription(input: string): string {
  return input
    .replace(/\s+/g, ' ')
    .replace(/\s*[-–]\s*$/, '')
    .trim()
    .slice(0, 120)
}
