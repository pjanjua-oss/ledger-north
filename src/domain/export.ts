import { isIOS } from '../lib/platform'
import { categoryLabel, categoryPath } from './categories'
import { decimal, formatDate, money } from './money'
import { summarize, type DateRange } from './report'
import type { Entry, Settings } from './types'

const CSV_COLUMNS = [
  'Date',
  'Merchant',
  'Category',
  'Note',
  'Payment method',
  'Province',
  'Net',
  'GST/HST/QST',
  'PST/RST',
  'Total',
  'Km',
  'Rate',
  'Days',
  'Billable',
  'Reimbursed',
  'Receipt',
  'Categorized by',
]

function csvCell(value: string | number): string {
  const text = String(value ?? '')
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function entriesToCsv(entries: Entry[]): string {
  const rows = entries.map((entry) =>
    [
      entry.date,
      entry.merchant,
      categoryLabel(entry.categoryId),
      entry.note,
      entry.paymentMethod,
      entry.province,
      decimal(entry.net),
      decimal(entry.taxRecoverable),
      decimal(entry.taxOther),
      decimal(entry.total),
      entry.mileage?.km ?? '',
      entry.mileage ? decimal(entry.mileage.ratePerKm) : '',
      entry.perDiem?.days ?? '',
      entry.billable ? 'yes' : 'no',
      entry.reimbursed ? 'yes' : 'no',
      entry.receiptId ? 'yes' : 'no',
      entry.categorySource,
    ]
      .map(csvCell)
      .join(','),
  )
  // BOM so Excel opens accented merchant names correctly.
  return `﻿${CSV_COLUMNS.join(',')}\n${rows.join('\n')}\n`
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Give the browser a tick to start the download before revoking.
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/**
 * Get a file off the device.
 *
 * The share sheet is the only route that works on an iPhone: Safari ignores the
 * `download` attribute, so a plain link there navigates to the file or does
 * nothing at all. If sharing is refused we open the blob in a tab, which at
 * least puts Safari's own share button in reach. Desktop browsers take the
 * ordinary download path.
 *
 * Note that `navigator.share` needs transient user activation, so callers must
 * not do slow work between the tap and this call - see the module prefetch in
 * the reports screen.
 */
export async function shareOrDownload(blob: Blob, filename: string, title: string): Promise<void> {
  const file = new File([blob], filename, { type: blob.type })
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean }

  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title })
      return
    } catch (error) {
      // Dismissing the sheet is a deliberate cancel, not a failure to route
      // around.
      if ((error as Error)?.name === 'AbortError') return
    }
  }

  if (isIOS()) {
    const url = URL.createObjectURL(blob)
    const opened = window.open(url, '_blank')
    if (!opened) location.href = url
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
    return
  }

  downloadBlob(blob, filename)
}

/**
 * Warm the PDF modules ahead of the tap.
 *
 * Safari expires transient user activation a few seconds after a tap, and
 * fetching 350 kB of jsPDF on a phone connection can burn through that - at
 * which point `navigator.share` throws NotAllowedError and the export is stuck
 * in a tab instead of the share sheet. Loading on screen entry avoids the race.
 */
export function prefetchPdfEngine(): void {
  void import('jspdf')
  void import('jspdf-autotable')
}

/**
 * Make text safe for jsPDF's built-in fonts.
 *
 * Helvetica in jsPDF is WinAnsi-encoded, so anything outside Latin-1 comes out
 * as mojibake rather than being dropped - an emoji prints as "Ø=ÜÎ" and an
 * arrow as "!'". The categories carry emoji and mileage entries are labelled
 * "A -> B", so this is not a rare edge: it hits most reports.
 *
 * Embedding a Unicode font would fix it properly but costs hundreds of
 * kilobytes in the bundle for decoration nobody needs on a printed expense
 * claim. Transliterating the punctuation that matters and dropping the rest
 * keeps the report readable and the download small.
 */
export function pdfSafe(input: string): string {
  return (
    input
      // Pictographs, dingbats, flags, and the variation selectors that follow
      // them. Emoji are decoration here; the label beside them carries meaning.
      .replace(
        /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F1E6}-\u{1F1FF}\u{200D}\u{20E3}]/gu,
        '',
      )
      // Typographic punctuation that Latin-1 cannot represent.
      .replace(/[→➡]/g, '->')
      .replace(/[←]/g, '<-')
      .replace(/[—–]/g, '-')
      .replace(/[‘’‛]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/…/g, '...')
      .replace(/ /g, ' ')
      // Anything still outside Latin-1 would print as noise.
      .replace(/[^\x00-\xFF]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
  )
}

/**
 * The icon as a data URL, for the report letterhead.
 *
 * It is read from the precached icon rather than bundled, so it still resolves
 * offline. Any failure returns null and the report simply prints without it -
 * a missing logo must never cost someone their export.
 */
async function logoDataUrl(): Promise<string | null> {
  try {
    // BASE_URL so this resolves under a sub-path deploy, not just at the root.
    const response = await fetch(`${import.meta.env.BASE_URL}icons/logo-96.png`)
    if (!response.ok) return null
    const blob = await response.blob()
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

/**
 * jsPDF and its html2canvas dependency are ~350 kB and only needed when someone
 * actually exports, so they load on demand rather than on app start.
 */
export async function buildPdf(
  entries: Entry[],
  range: DateRange,
  settings: Settings,
): Promise<Blob> {
  const [{ jsPDF }, { default: autoTable }, logo] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    logoDataUrl(),
  ])
  const totals = summarize(entries)
  const doc = new jsPDF({ unit: 'pt', format: 'letter' })
  const marginX = 40

  if (logo) {
    doc.addImage(logo, 'PNG', marginX, 34, 34, 34, undefined, 'MEDIUM')
  }
  const titleX = logo ? marginX + 46 : marginX

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text('Expense Report', titleX, 48)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(90)
  const heading = [
    pdfSafe(settings.businessName || settings.preparerName || 'Personnel Expense Tracker'),
    `${formatDate(range.from)} to ${formatDate(range.to)}`,
    `${totals.count} ${totals.count === 1 ? 'entry' : 'entries'} - ${money(totals.total)} total`,
  ]
  heading.forEach((line, index) => doc.text(line, titleX, 66 + index * 13))
  doc.setTextColor(0)

  autoTable(doc, {
    startY: 118,
    head: [['Category', '#', 'Net', 'GST/HST', 'Total', 'Deductible']],
    body: totals.byCategory.map((row) => [
      pdfSafe(row.label),
      String(row.count),
      money(row.net),
      money(row.taxRecoverable),
      money(row.total),
      money(row.deductible),
    ]),
    foot: [
      [
        'Total',
        String(totals.count),
        money(totals.net),
        money(totals.taxRecoverable),
        money(totals.total),
        money(totals.deductible),
      ],
    ],
    theme: 'striped',
    styles: { fontSize: 9, cellPadding: 5 },
    headStyles: { fillColor: [33, 125, 72], textColor: 255 },
    footStyles: { fillColor: [235, 247, 240], textColor: 25, fontStyle: 'bold' },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
    },
  })

  const afterSummary = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY

  autoTable(doc, {
    startY: afterSummary + 26,
    head: [['Date', 'Merchant', 'Category', 'Net', 'Tax', 'Total', 'Rcpt']],
    body: entries
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((entry) => [
        entry.date,
        pdfSafe(entry.merchant) || '-',
        pdfSafe(categoryPath(entry.categoryId)),
        money(entry.net),
        money(entry.taxRecoverable + entry.taxOther),
        money(entry.total),
        entry.receiptId ? 'Y' : '',
      ]),
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [33, 125, 72], textColor: 255 },
    columnStyles: {
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'center' },
    },
  })

  const pageCount = doc.getNumberOfPages()
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page)
    doc.setFontSize(8)
    doc.setTextColor(140)
    doc.text(
      `Page ${page} of ${pageCount}`,
      doc.internal.pageSize.getWidth() - marginX,
      doc.internal.pageSize.getHeight() - 24,
      { align: 'right' },
    )
    if (totals.taxRecoverable > 0 && settings.gstRegistrant) {
      doc.text(
        `Input tax credits claimed on this report: ${money(totals.taxRecoverable)}`,
        marginX,
        doc.internal.pageSize.getHeight() - 24,
      )
    }
  }

  return doc.output('blob')
}

