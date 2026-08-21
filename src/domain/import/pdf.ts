import { parseAmount, parseDate, tidyDescription } from './fields'
import type { ParseResult, RawTransaction } from './types'

/**
 * PDF statement import.
 *
 * This is best-effort by nature. A PDF carries no table structure - only glyphs
 * at coordinates - so transactions have to be reconstructed by grouping text
 * into visual rows and then reading each row. That works well for the ordinary
 * "date, description, amount, balance" statement layout and less well for
 * anything unusual, and not at all for a scanned statement, which holds images
 * rather than text.
 *
 * Everything parsed is therefore shown for review before it is imported, and
 * rows that required a guess are flagged rather than quietly accepted.
 */

interface TextItem {
  str: string
  transform: number[]
  width: number
}

/** Group glyph runs into visual lines by their baseline. */
function toLines(items: TextItem[]): { text: string; x: number[] }[] {
  const byLine = new Map<number, { str: string; x: number }[]>()

  for (const item of items) {
    if (!item.str.trim()) continue
    const y = Math.round(item.transform[5])
    // Round to a 3pt band so a slightly raised character stays on its line.
    const key = Math.round(y / 3)
    const bucket = byLine.get(key) ?? []
    bucket.push({ str: item.str, x: item.transform[4] })
    byLine.set(key, bucket)
  }

  return [...byLine.entries()]
    // PDF y-coordinates grow upward, so descending y is top-to-bottom.
    .sort((a, b) => b[0] - a[0])
    .map(([, parts]) => {
      parts.sort((a, b) => a.x - b.x)
      let text = ''
      let previousEnd = -Infinity
      for (const part of parts) {
        // Insert a space where the gap is wide enough to be one, since PDFs
        // often position words rather than writing space characters.
        if (previousEnd !== -Infinity && part.x - previousEnd > 1.5) text += ' '
        text += part.str
        previousEnd = part.x + part.str.length * 3
      }
      return { text: text.replace(/\s+/g, ' ').trim(), x: parts.map((part) => part.x) }
    })
    .filter((line) => line.text.length > 0)
}

/** Statements often print the year once, in a header line. */
function findStatementYear(lines: string[]): number | undefined {
  for (const line of lines.slice(0, 40)) {
    const match = line.match(/\b(20\d{2})\b/)
    if (match) return +match[1]
  }
  return undefined
}

const DATE_AT_START =
  /^((?:\d{1,2}[-/]\d{1,2}(?:[-/]\d{2,4})?)|(?:[A-Za-zéû]{3,9}\.?\s+\d{1,2}(?:,?\s*\d{4})?)|(?:\d{1,2}\s+[A-Za-zéû]{3,9}\.?(?:,?\s*\d{4})?)|(?:\d{4}-\d{2}-\d{2}))\s+(.*)$/

/** Money-shaped tokens: require decimals so reference numbers don't match. */
const MONEY = /(?:^|\s)(-?\$?\(?-?[\d,]+\.\d{2}\)?-?(?:\s?CR)?)(?=\s|$)/gi

export async function parsePdf(file: File): Promise<ParseResult> {
  const pdfjs = await import('pdfjs-dist')
  // Vite resolves this to a hashed asset URL; pdf.js needs a real worker or it
  // parses on the main thread and blocks the UI on a large statement.
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

  const data = await file.arrayBuffer()
  const doc = await pdfjs.getDocument({ data, isEvalSupported: false }).promise

  const allLines: string[] = []
  for (let page = 1; page <= doc.numPages; page += 1) {
    const content = await (await doc.getPage(page)).getTextContent()
    allLines.push(...toLines(content.items as TextItem[]).map((line) => line.text))
  }

  const notes: string[] = []
  const skipped: ParseResult['skipped'] = []
  const transactions: RawTransaction[] = []

  if (allLines.join('').trim().length < 40) {
    return {
      transactions: [],
      skipped: [],
      notes: [
        'This PDF has no readable text - it is most likely a scan or a photo of a statement. Reading those needs OCR, which this app does not do. Download the statement as CSV instead.',
      ],
    }
  }

  const defaultYear = findStatementYear(allLines)
  let sawBalanceColumn = false

  for (const line of allLines) {
    const dateMatch = line.match(DATE_AT_START)
    if (!dateMatch) continue

    const date = parseDate(dateMatch[1], { defaultYear })
    if (!date) continue

    const rest = dateMatch[2]
    const money = [...rest.matchAll(MONEY)].map((match) => ({
      text: match[1],
      index: match.index ?? 0,
    }))
    if (!money.length) continue

    // A statement line normally ends "... amount balance". Two trailing numbers
    // means the last is the running balance; one means it is the amount.
    let amountToken = money[money.length - 1]
    let warning: string | undefined
    if (money.length >= 2) {
      amountToken = money[money.length - 2]
      sawBalanceColumn = true
    }
    if (money.length > 2) {
      warning = 'This row had several amounts - check which one was taken'
    }

    const value = parseAmount(amountToken.text)
    if (value === null || value === 0) continue

    const description = tidyDescription(rest.slice(0, amountToken.index))
    if (!description) continue

    // Statement PDFs are one-sided: a debit column is not marked, so the sign
    // has to come from the text. Deposits and payments received are credits.
    const isCredit =
      /\b(deposit|dépôt|depot|payment received|paiement recu|paiement reçu|transfer in|virement|refund|remboursement|credit|interest paid|rebate|cashback|reversal)\b/i.test(
        description,
      )

    transactions.push({
      date,
      description,
      amount: isCredit ? -Math.abs(value) : Math.abs(value),
      sourceLine: line,
      warning,
    })
  }

  if (!transactions.length) {
    notes.push(
      'Text was read from this PDF, but no lines looked like "date … amount". The statement layout may be one this parser does not recognise - the CSV export from your bank will import exactly.',
    )
  } else {
    notes.push(
      `Reconstructed ${transactions.length} row${transactions.length === 1 ? '' : 's'} from ${doc.numPages} page${doc.numPages === 1 ? '' : 's'}.`,
    )
    if (sawBalanceColumn) {
      notes.push('Lines with two amounts were read as "amount, then running balance".')
    }
    if (defaultYear) notes.push(`Rows without a year were dated ${defaultYear}.`)
    notes.push(
      'PDF statements have no fixed structure, so check the amounts against the statement before importing.',
    )
  }

  return { transactions, skipped, notes }
}
