const CAD = new Intl.NumberFormat('en-CA', {
  style: 'currency',
  currency: 'CAD',
  minimumFractionDigits: 2,
})

export function money(cents: number): string {
  return CAD.format(cents / 100)
}

/** Bare number, for CSV columns and inputs. */
export function decimal(cents: number): string {
  return (cents / 100).toFixed(2)
}

/** Parse "$1,234.56", "1234.56", "1234" -> cents. Returns 0 for junk. */
export function parseMoney(input: string): number {
  const cleaned = input.replace(/[^0-9.-]/g, '')
  if (!cleaned || cleaned === '-' || cleaned === '.') return 0
  const value = Number(cleaned)
  return Number.isFinite(value) ? Math.round(value * 100) : 0
}

export function parseNumber(input: string): number {
  const value = Number(input.replace(/[^0-9.-]/g, ''))
  return Number.isFinite(value) ? value : 0
}

export function todayISO(): string {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}

export function monthOf(iso: string): string {
  return iso.slice(0, 7)
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-CA', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatDateShort(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })
}

export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-CA', { month: 'long', year: 'numeric' })
}

export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number)
  const date = new Date(y, m - 1 + delta, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
