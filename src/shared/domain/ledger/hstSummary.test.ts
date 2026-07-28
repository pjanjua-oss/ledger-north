import { describe, expect, it } from 'vitest';
import { normalBalanceForType, type Account, type JournalEntry } from '../types';
import { computeHstSummary } from './hstSummary';

function account(id: number, code: string, name: string, accountType: Account['accountType']): Account {
  return {
    id,
    code,
    name,
    accountType,
    accountSubtype: null,
    normalBalance: normalBalanceForType(accountType),
    parentId: null,
    gifiCode: null,
    isActive: true,
    isSystem: false,
    description: null,
  };
}

const CASH = account(1, '1000', 'Cash', 'Asset');
const SALES = account(2, '4000', 'Sales Revenue', 'Revenue');
const RENT = account(3, '5090', 'Rent / Lease', 'Expense');
const BANK_CHARGES = account(4, '5010', 'Bank Charges', 'Expense');
const OFFICE_SUPPLIES = account(5, '5040', 'Office Supplies', 'Expense');
const ACCOUNTS: Account[] = [CASH, SALES, RENT, BANK_CHARGES, OFFICE_SUPPLIES];

function entry(
  id: number,
  entryDate: string,
  lines: {
    accountId: number;
    debitCents?: number;
    creditCents?: number;
    taxCode?: 'HST' | 'NonHST' | 'Manual' | null;
    manualHstCents?: number | null;
  }[],
): JournalEntry {
  return {
    id,
    entryDate,
    memo: null,
    reference: null,
    status: 'posted',
    createdAt: entryDate,
    postedAt: entryDate,
    lines: lines.map((l, i) => ({
      id: id * 100 + i,
      journalEntryId: id,
      accountId: l.accountId,
      debitCents: l.debitCents ?? 0,
      creditCents: l.creditCents ?? 0,
      description: null,
      lineOrder: i,
      taxCode: l.taxCode ?? null,
      manualHstCents: l.manualHstCents ?? null,
    })),
  };
}

describe('computeHstSummary', () => {
  const entries: JournalEntry[] = [
    // $1,130.00 tax-inclusive sale -> $130.00 HST collected
    entry(1, '2026-01-10', [
      { accountId: CASH.id, debitCents: 113000 },
      { accountId: SALES.id, creditCents: 113000, taxCode: 'HST' },
    ]),
    // $565.00 tax-inclusive rent -> $65.00 ITC
    entry(2, '2026-01-15', [
      { accountId: RENT.id, debitCents: 56500, taxCode: 'HST' },
      { accountId: CASH.id, creditCents: 56500 },
    ]),
    // Bank charges are HST-exempt — should not affect totals at all
    entry(3, '2026-01-20', [
      { accountId: BANK_CHARGES.id, debitCents: 10000, taxCode: 'NonHST' },
      { accountId: CASH.id, creditCents: 10000 },
    ]),
    // Manual HST — excluded from collected/itc, surfaced separately
    entry(4, '2026-02-01', [
      { accountId: OFFICE_SUPPLIES.id, debitCents: 22600, taxCode: 'Manual' },
      { accountId: CASH.id, creditCents: 22600 },
    ]),
  ];

  it('computes collected, ITC, and net payable per month', () => {
    const result = computeHstSummary(ACCOUNTS, entries, '2026-01-01', '2026-02-28');
    const jan = result.monthly.find((m) => m.period === '2026-01')!;
    expect(jan.collectedCents).toBe(13000);
    expect(jan.itcCents).toBe(6500);
    expect(jan.netPayableCents).toBe(6500);

    const feb = result.monthly.find((m) => m.period === '2026-02')!;
    expect(feb.collectedCents).toBe(0);
    expect(feb.itcCents).toBe(0);
    expect(feb.manualCount).toBe(1);
    expect(feb.manualAmountCents).toBe(22600);
  });

  it('rolls monthly figures up into quarterly and annual buckets', () => {
    const result = computeHstSummary(ACCOUNTS, entries, '2026-01-01', '2026-02-28');
    const q1 = result.quarterly.find((q) => q.period === '2026-Q1')!;
    expect(q1.collectedCents).toBe(13000);
    expect(q1.itcCents).toBe(6500);
    expect(q1.netPayableCents).toBe(6500);

    const year = result.annual.find((y) => y.period === '2026')!;
    expect(year.collectedCents).toBe(13000);
    expect(year.itcCents).toBe(6500);
  });

  it('breaks down HST by account and direction', () => {
    const result = computeHstSummary(ACCOUNTS, entries, '2026-01-01', '2026-02-28');
    const salesRow = result.byAccount.find((r) => r.account.id === SALES.id)!;
    expect(salesRow.direction).toBe('collected');
    expect(salesRow.hstCents).toBe(13000);

    const rentRow = result.byAccount.find((r) => r.account.id === RENT.id)!;
    expect(rentRow.direction).toBe('itc');
    expect(rentRow.hstCents).toBe(6500);

    // NonHST and Manual lines never appear in the automatic HST/ITC breakdown
    expect(result.byAccount.some((r) => r.account.id === BANK_CHARGES.id)).toBe(false);
    expect(result.byAccount.some((r) => r.account.id === OFFICE_SUPPLIES.id)).toBe(false);
  });

  it('lists Manual-tagged lines separately for the accountant to calculate by hand', () => {
    const result = computeHstSummary(ACCOUNTS, entries, '2026-01-01', '2026-02-28');
    expect(result.manualReviewLines).toHaveLength(1);
    expect(result.manualReviewLines[0]).toMatchObject({ account: OFFICE_SUPPLIES, baseAmountCents: 22600, manualHstCents: null });
  });

  it('folds an entered manual HST amount into the totals once linked, and stops flagging it as pending', () => {
    const entered: JournalEntry[] = [
      entry(6, '2026-03-01', [
        { accountId: OFFICE_SUPPLIES.id, debitCents: 22600, taxCode: 'Manual', manualHstCents: 2000 },
        { accountId: CASH.id, creditCents: 22600 },
      ]),
    ];
    const result = computeHstSummary(ACCOUNTS, entered, '2026-03-01', '2026-03-31');
    const march = result.monthly.find((m) => m.period === '2026-03')!;
    expect(march.itcCents).toBe(2000);
    expect(march.manualCount).toBe(0);
    expect(march.manualAmountCents).toBe(0);

    const officeSuppliesRow = result.byAccount.find((r) => r.account.id === OFFICE_SUPPLIES.id)!;
    expect(officeSuppliesRow.direction).toBe('itc');
    expect(officeSuppliesRow.hstCents).toBe(2000);

    expect(result.manualReviewLines).toHaveLength(1);
    expect(result.manualReviewLines[0].manualHstCents).toBe(2000);
  });

  it('excludes draft and out-of-range entries', () => {
    const draft: JournalEntry = { ...entries[0], id: 99, status: 'draft' };
    const outOfRange = entry(5, '2025-12-31', [
      { accountId: CASH.id, debitCents: 113000 },
      { accountId: SALES.id, creditCents: 113000, taxCode: 'HST' },
    ]);
    const result = computeHstSummary(ACCOUNTS, [...entries, draft, outOfRange], '2026-01-01', '2026-02-28');
    const jan = result.monthly.find((m) => m.period === '2026-01')!;
    expect(jan.collectedCents).toBe(13000); // unchanged by the draft duplicate or the 2025 entry
  });
});
