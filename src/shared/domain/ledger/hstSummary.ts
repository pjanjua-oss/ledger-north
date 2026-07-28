import type { Account, JournalEntry, JournalEntryLine } from '../types';

/**
 * Flat-rate assumption: every line tagged 'HST' represents a tax-INCLUSIVE amount at 13%
 * (the Ontario/most-common HST rate). The embedded tax is amount * 13/113. This is a bookkeeping
 * estimate, not a province-aware or filing-ready calculation — provinces with a different rate
 * (5% GST-only, 15% Atlantic HST, etc.) or non-standard treatment should use 'Manual' instead.
 * 'Manual' lines are excluded from the automatic calculation UNTIL the accountant enters the real
 * HST amount they calculated from the source invoice (see manualHstCents) — once entered, that
 * figure is used exactly as given, folded into the totals the same way an 'HST' line would be.
 */
const HST_RATE_NUMERATOR = 13;
const HST_RATE_DENOMINATOR = 113;

export function hstPortionCents(amountCents: number): number {
  return Math.round((amountCents * HST_RATE_NUMERATOR) / HST_RATE_DENOMINATOR);
}

function lineAmountCents(line: JournalEntryLine): number {
  return line.debitCents > 0 ? line.debitCents : line.creditCents;
}

export interface HstPeriodSummary {
  /** 'YYYY-MM' for monthly, 'YYYY-Q#' for quarterly, 'YYYY' for annual. */
  period: string;
  /** HST collected from customers (output tax) — Revenue-type accounts tagged 'HST'. */
  collectedCents: number;
  /** Input Tax Credits — HST paid on Expense/Asset-type accounts tagged 'HST'. */
  itcCents: number;
  /** collected - itc. Positive = owed to CRA, negative = refund. */
  netPayableCents: number;
  /** Lines tagged 'Manual' in this period that still have no entered amount — excluded from the
   * totals above, pending the accountant's calculation. */
  manualCount: number;
  manualAmountCents: number;
}

export type HstDirection = 'collected' | 'itc';

export interface HstAccountBreakdownRow {
  account: Account;
  direction: HstDirection;
  hstCents: number;
  baseAmountCents: number;
}

export interface HstManualReviewLine {
  lineId: number;
  entryId: number;
  entryDate: string;
  account: Account;
  description: string | null;
  baseAmountCents: number;
  /** The accountant's entered HST amount for this line, or null if not yet entered. */
  manualHstCents: number | null;
}

export interface HstSummaryResult {
  monthly: HstPeriodSummary[];
  quarterly: HstPeriodSummary[];
  annual: HstPeriodSummary[];
  byAccount: HstAccountBreakdownRow[];
  /** Every 'Manual' line in range, entered or not — the input tab uses this list directly. */
  manualReviewLines: HstManualReviewLine[];
}

function emptyPeriod(period: string): HstPeriodSummary {
  return { period, collectedCents: 0, itcCents: 0, netPayableCents: 0, manualCount: 0, manualAmountCents: 0 };
}

/**
 * Builds the HST/GST payable picture for a date range: collected vs. ITC by month/quarter/year,
 * a by-account breakdown (which categories are driving output tax vs. input tax credits), and a
 * list of every 'Manual' line — entered ones are already folded into the totals above; pending
 * ones are called out via manualCount/manualAmountCents for the accountant to still calculate.
 */
export function computeHstSummary(
  accounts: Account[],
  entries: JournalEntry[],
  periodStart: string,
  periodEnd: string,
): HstSummaryResult {
  const accountById = new Map(accounts.map((a) => [a.id, a]));
  const monthly = new Map<string, HstPeriodSummary>();
  const quarterly = new Map<string, HstPeriodSummary>();
  const annual = new Map<string, HstPeriodSummary>();
  const byAccountMap = new Map<string, HstAccountBreakdownRow>();
  const manualReviewLines: HstManualReviewLine[] = [];

  function bucket(map: Map<string, HstPeriodSummary>, key: string): HstPeriodSummary {
    let existing = map.get(key);
    if (!existing) {
      existing = emptyPeriod(key);
      map.set(key, existing);
    }
    return existing;
  }

  function applyHst(periodKeys: [Map<string, HstPeriodSummary>, string][], account: Account, direction: HstDirection, hstCents: number, baseCents: number) {
    for (const [map, key] of periodKeys) {
      const p = bucket(map, key);
      if (direction === 'collected') p.collectedCents += hstCents;
      else p.itcCents += hstCents;
      p.netPayableCents = p.collectedCents - p.itcCents;
    }
    const acctKey = `${account.id}:${direction}`;
    let row = byAccountMap.get(acctKey);
    if (!row) {
      row = { account, direction, hstCents: 0, baseAmountCents: 0 };
      byAccountMap.set(acctKey, row);
    }
    row.hstCents += hstCents;
    row.baseAmountCents += baseCents;
  }

  for (const entry of entries) {
    if (entry.status !== 'posted') continue;
    if (entry.entryDate < periodStart || entry.entryDate > periodEnd) continue;

    const year = Number(entry.entryDate.slice(0, 4));
    const month = Number(entry.entryDate.slice(5, 7));
    const monthKey = entry.entryDate.slice(0, 7);
    const quarterKey = `${year}-Q${Math.ceil(month / 3)}`;
    const yearKey = String(year);
    const periodKeys: [Map<string, HstPeriodSummary>, string][] = [
      [monthly, monthKey],
      [quarterly, quarterKey],
      [annual, yearKey],
    ];

    for (const line of entry.lines) {
      const account = accountById.get(line.accountId);
      if (!account || !line.taxCode) continue;
      const base = lineAmountCents(line);
      const direction: HstDirection = account.accountType === 'Revenue' ? 'collected' : 'itc';

      if (line.taxCode === 'Manual') {
        manualReviewLines.push({
          lineId: line.id,
          entryId: entry.id,
          entryDate: entry.entryDate,
          account,
          description: line.description,
          baseAmountCents: base,
          manualHstCents: line.manualHstCents,
        });

        if (line.manualHstCents !== null) {
          applyHst(periodKeys, account, direction, line.manualHstCents, base);
        } else {
          for (const [map, key] of periodKeys) {
            const p = bucket(map, key);
            p.manualCount += 1;
            p.manualAmountCents += base;
          }
        }
        continue;
      }

      if (line.taxCode !== 'HST') continue;
      applyHst(periodKeys, account, direction, hstPortionCents(base), base);
    }
  }

  const byPeriod = (a: HstPeriodSummary, b: HstPeriodSummary) => a.period.localeCompare(b.period);

  return {
    monthly: Array.from(monthly.values()).sort(byPeriod),
    quarterly: Array.from(quarterly.values()).sort(byPeriod),
    annual: Array.from(annual.values()).sort(byPeriod),
    byAccount: Array.from(byAccountMap.values()).sort((a, b) => b.hstCents - a.hstCents),
    manualReviewLines: manualReviewLines.sort((a, b) => a.entryDate.localeCompare(b.entryDate)),
  };
}
