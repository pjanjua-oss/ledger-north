import { looksLikeAmount, looksLikeDate, parseAmount, parseDate, tidyDescription } from './fields'
import type { CsvLayout, ParseResult, RawTransaction } from './types'

/**
 * Bank CSV import.
 *
 * There is no standard here. RBC writes a header and splits the description
 * across two columns; TD writes no header at all and uses separate debit and
 * credit columns; BMO puts several lines of preamble above the data; CIBC gives
 * you four unlabelled columns. So rather than matching known banks, this reads
 * the shape of the file: find the rows that look like transactions, then work
 * out which column is which from the data itself.
 */

/** Split CSV text into rows, honouring quoted fields and embedded newlines. */
export function splitCsv(text: string, delimiter: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false

  // Strip a UTF-8 BOM, which Excel writes and which otherwise corrupts the
  // first header cell.
  const input = text.replace(/^﻿/, '')

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i]

    if (quoted) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          field += '"'
          i += 1
        } else {
          quoted = false
        }
      } else {
        field += char
      }
      continue
    }

    if (char === '"') {
      quoted = true
    } else if (char === delimiter) {
      row.push(field)
      field = ''
    } else if (char === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else if (char !== '\r') {
      field += char
    }
  }

  if (field !== '' || row.length) {
    row.push(field)
    rows.push(row)
  }

  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ''))
}

/** Pick the delimiter that yields the most consistent column count. */
function sniffDelimiter(text: string): string {
  const sample = text.split('\n').slice(0, 30).join('\n')
  let best = ','
  let bestScore = -1

  for (const candidate of [',', ';', '\t', '|']) {
    const rows = splitCsv(sample, candidate)
    if (rows.length < 2) continue
    const counts = rows.map((row) => row.length)
    const modal = counts.sort((a, b) => a - b)[Math.floor(counts.length / 2)]
    if (modal < 2) continue
    // Favour many columns, penalise rows that disagree about how many.
    const consistent = counts.filter((count) => count === modal).length / counts.length
    const score = modal * consistent
    if (score > bestScore) {
      bestScore = score
      best = candidate
    }
  }

  return best
}

function detectLayout(rows: string[][]): CsvLayout | null {
  const width = rows.reduce((max, row) => Math.max(max, row.length), 0)
  if (width < 2) return null

  // The first row that carries both a date and an amount starts the data; rows
  // above it are a header, a preamble, or both.
  const firstDataRow = rows.findIndex(
    (row) => row.some((cell) => looksLikeDate(cell)) && row.some((cell) => looksLikeAmount(cell)),
  )
  if (firstDataRow < 0) return null

  const dataRows = rows.slice(firstDataRow)
  const headerRow =
    firstDataRow > 0 && rows[firstDataRow - 1].length >= width - 1 ? rows[firstDataRow - 1] : null

  const scoreColumn = (index: number, test: (cell: string) => boolean) =>
    dataRows.filter((row) => test((row[index] ?? '').trim())).length / dataRows.length

  const dateScores = Array.from({ length: width }, (_, i) => scoreColumn(i, looksLikeDate))
  const amountScores = Array.from({ length: width }, (_, i) => scoreColumn(i, looksLikeAmount))

  const dateColumn = dateScores.indexOf(Math.max(...dateScores))
  if (dateScores[dateColumn] < 0.6) return null

  const header = (index: number) => (headerRow?.[index] ?? '').toLowerCase()

  // Explicit debit/credit columns, by name where the file names them and by
  // shape where it does not: two mostly-empty numeric columns side by side,
  // because any one transaction fills only one of them.
  let debitColumn = -1
  let creditColumn = -1
  for (let i = 0; i < width; i += 1) {
    if (/debit|withdraw|paiement|retrait|charge/.test(header(i))) debitColumn = i
    if (/credit|deposit|dépôt|depot/.test(header(i))) creditColumn = i
  }

  if (debitColumn < 0 && creditColumn < 0 && !headerRow) {
    const sparse = Array.from({ length: width }, (_, i) => i).filter((i) => {
      if (i === dateColumn) return false
      const filledCells = dataRows.filter((row) => (row[i] ?? '').trim() !== '')
      const filled = filledCells.length / dataRows.length
      if (filled <= 0.05 || filled >= 0.95) return false
      // Score against the cells that have content, not against every row. A
      // credit column is empty on most rows by definition, so measuring across
      // all of them makes a perfectly good money column look like noise.
      const moneyRatio =
        filledCells.filter((row) => looksLikeAmount((row[i] ?? '').trim())).length /
        filledCells.length
      return moneyRatio > 0.9
    })
    if (sparse.length === 2) {
      // Statements list money out before money in.
      debitColumn = sparse[0]
      creditColumn = sparse[1]
    }
  }

  let amountColumn = -1
  if (debitColumn < 0 || creditColumn < 0) {
    debitColumn = -1
    creditColumn = -1
    const candidates = Array.from({ length: width }, (_, i) => i)
      .filter((i) => i !== dateColumn && amountScores[i] > 0.7)
      // A balance column is also numeric; prefer one the header names, else the
      // leftmost, since balance conventionally trails the amount.
      .sort((a, b) => {
        const named = (i: number) => (/amount|montant|value|cad|sum/.test(header(i)) ? 1 : 0)
        const balance = (i: number) => (/balance|solde/.test(header(i)) ? 1 : 0)
        return balance(a) - balance(b) || named(b) - named(a) || a - b
      })
    amountColumn = candidates[0] ?? -1
  }

  if (amountColumn < 0 && debitColumn < 0) return null

  // Everything textual that isn't a date or a number is description. RBC and
  // others split it across two columns, so keep them all and join later.
  const descriptionColumns = Array.from({ length: width }, (_, i) => i).filter((i) => {
    if (i === dateColumn || i === amountColumn || i === debitColumn || i === creditColumn) {
      return false
    }
    // "Transaction Type" holds DEBIT/CREDIT markers, which are textual but say
    // nothing about the merchant.
    if (/balance|solde|card|account|compte|cheque|number|\btype\b/.test(header(i))) return false
    const texty =
      dataRows.filter((row) => {
        const cell = (row[i] ?? '').trim()
        return cell.length > 2 && !looksLikeAmount(cell) && !looksLikeDate(cell)
      }).length / dataRows.length
    return texty > 0.4
  })

  // Ambiguous dates. A value above 12 in either position settles it outright;
  // only when every row is ambiguous do conventions come into play.
  let dayFirst = false
  let dateAmbiguous = true
  for (const row of dataRows) {
    const cell = (row[dateColumn] ?? '').trim().replace(/(\d)\.(?=\d)/g, '$1/')
    const match = cell.match(/^(\d{1,2})[-/](\d{1,2})[-/]/)
    if (!match) {
      // An ISO or month-name date is not ambiguous in the first place.
      if (cell) dateAmbiguous = false
      continue
    }
    if (+match[1] > 12) {
      dayFirst = true
      dateAmbiguous = false
      break
    }
    if (+match[2] > 12) {
      dateAmbiguous = false
      break
    }
  }

  if (dateAmbiguous) {
    // Two conventions travel together: dotted separators and comma decimals are
    // both day-first habits. DD.MM.YYYY is standard; MM.DD.YYYY is effectively
    // never written.
    const dotted = dataRows.some((row) => /^\d{1,2}\.\d{1,2}\./.test((row[dateColumn] ?? '').trim()))
    const commaDecimal = dataRows.some((row) =>
      row.some((cell) => /^-?[\d.]+,\d{2}$/.test(cell.trim())),
    )
    if (dotted || commaDecimal) dayFirst = true
  }

  // Money out is usually negative. If most values are positive the file is
  // probably a credit-card export, where a charge is written positive.
  let negativeIsExpense = true
  if (amountColumn >= 0) {
    const values = dataRows
      .map((row) => parseAmount((row[amountColumn] ?? '').trim()))
      .filter((value): value is number => value !== null && value !== 0)
    const negatives = values.filter((value) => value < 0).length
    negativeIsExpense = values.length === 0 || negatives >= values.length * 0.25
  }

  return {
    delimiter: '',
    headerRow,
    dateColumn,
    descriptionColumns: descriptionColumns.length ? descriptionColumns : [dateColumn + 1],
    amountColumn,
    debitColumn,
    creditColumn,
    negativeIsExpense,
    dayFirst,
    firstDataRow,
  }
}

export function parseCsv(text: string, override?: Partial<CsvLayout>): ParseResult {
  const delimiter = override?.delimiter || sniffDelimiter(text)
  const rows = splitCsv(text, delimiter)

  if (!rows.length) {
    return { transactions: [], skipped: [], notes: ['The file is empty.'] }
  }

  const detected = detectLayout(rows)
  if (!detected) {
    return {
      transactions: [],
      skipped: [],
      notes: [
        'Could not find a date column and an amount column in this file. If it is a bank export, try downloading it as CSV rather than Excel.',
      ],
    }
  }

  const layout: CsvLayout = { ...detected, ...override, delimiter }
  const transactions: RawTransaction[] = []
  const skipped: ParseResult['skipped'] = []

  for (let i = layout.firstDataRow; i < rows.length; i += 1) {
    const row = rows[i]
    const line = row.join(' | ')

    const date = parseDate((row[layout.dateColumn] ?? '').trim(), { dayFirst: layout.dayFirst })
    if (!date) {
      skipped.push({ line, reason: 'No readable date' })
      continue
    }

    let amount: number | null = null
    if (layout.debitColumn >= 0 || layout.creditColumn >= 0) {
      const debit = parseAmount((row[layout.debitColumn] ?? '').trim())
      const credit = parseAmount((row[layout.creditColumn] ?? '').trim())
      if (debit) amount = Math.abs(debit)
      else if (credit) amount = -Math.abs(credit)
    } else {
      const value = parseAmount((row[layout.amountColumn] ?? '').trim())
      // Normalise to "positive means money out" whichever way the bank signs it.
      if (value !== null) amount = layout.negativeIsExpense ? -value : value
    }

    if (amount === null || amount === 0) {
      skipped.push({ line, reason: 'No readable amount' })
      continue
    }

    const description = tidyDescription(
      layout.descriptionColumns.map((index) => row[index] ?? '').join(' '),
    )

    transactions.push({
      date,
      description: description || '(no description)',
      amount,
      sourceLine: line,
      warning: description ? undefined : 'This row had no description to categorize from',
    })
  }

  const notes: string[] = []
  notes.push(
    layout.debitColumn >= 0
      ? 'Read separate debit and credit columns.'
      : `Read one amount column; ${layout.negativeIsExpense ? 'negative' : 'positive'} values treated as money out.`,
  )
  notes.push(
    layout.dayFirst ? 'Dates read as day/month.' : 'Dates read as month/day.',
  )
  const credits = transactions.filter((item) => item.amount < 0).length
  if (credits) {
    notes.push(`${credits} deposit${credits === 1 ? '' : 's'} or refund${credits === 1 ? '' : 's'} found - these are left unselected.`)
  }

  return { transactions, skipped, notes, layout }
}
