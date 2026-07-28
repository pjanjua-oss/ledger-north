import { newBillSchema, payBillSchema } from '@shared/validation/schemas';
import { getCurrentDb } from '../companyFile';
import { getAllBills, getBillById } from '../db/queries';
import { mapBillRow } from '../db/mappers';
import { ensureAccountByName } from '../db/ensureAccount';
import { journalCreate, journalPost, journalVoid } from './journal.handlers';

export async function billsList() {
  const db = getCurrentDb();
  return getAllBills(db);
}

export async function billsGet(id: number) {
  const db = getCurrentDb();
  const bill = await getBillById(db, id);
  if (!bill) throw new Error(`Bill ${id} not found.`);
  return bill;
}

/** Recording a bill posts it to the ledger immediately (Debit the expense/asset category, Credit
 * Accounts Payable) — matching how a real vendor bill increases what the company owes the moment
 * it's received, whether or not it's been paid yet. */
export async function billsCreate(input: unknown) {
  const payload = newBillSchema.parse(input);
  const db = getCurrentDb();

  const accountsPayableId = await ensureAccountByName(db, 'Accounts Payable', 'Liability', 'AP-DEFAULT', '2100', 'Current Liability');

  const entry = await journalCreate({
    entryDate: payload.billDate,
    memo: payload.memo ?? `Bill — vendor #${payload.vendorId}`,
    reference: null,
    lines: [
      {
        accountId: payload.categoryAccountId,
        debitCents: payload.amountCents,
        creditCents: 0,
        description: payload.memo ?? null,
        taxCode: payload.taxCode,
        manualHstCents: payload.taxCode === 'Manual' ? payload.manualHstCents : null,
      },
      { accountId: accountsPayableId, debitCents: 0, creditCents: payload.amountCents, description: payload.memo ?? null },
    ],
  });
  const posted = await journalPost(entry.id);

  const inserted = await db
    .insertInto('bills')
    .values({
      vendorId: payload.vendorId,
      billDate: payload.billDate,
      dueDate: payload.dueDate,
      categoryAccountId: payload.categoryAccountId,
      amountCents: payload.amountCents,
      taxCode: payload.taxCode,
      manualHstCents: payload.manualHstCents,
      memo: payload.memo,
      status: 'unpaid',
      billJournalEntryId: posted.id,
      paymentJournalEntryId: null,
    })
    .returningAll()
    .executeTakeFirstOrThrow();

  return mapBillRow(inserted);
}

/** Paying a bill posts a second entry (Debit Accounts Payable, Credit the bank account chosen),
 * settling the liability without touching the original expense recognition. */
export async function billsPay(input: unknown) {
  const { id, bankAccountId, paymentDate } = payBillSchema.parse(input);
  const db = getCurrentDb();
  const bill = await billsGet(id);
  if (bill.status !== 'unpaid') throw new Error('This bill has already been paid.');

  const accountsPayableId = await ensureAccountByName(db, 'Accounts Payable', 'Liability', 'AP-DEFAULT', '2100', 'Current Liability');

  const entry = await journalCreate({
    entryDate: paymentDate,
    memo: `Payment — bill #${bill.id}`,
    reference: `BILL-${bill.id}`,
    lines: [
      { accountId: accountsPayableId, debitCents: bill.amountCents, creditCents: 0, description: `Payment — bill #${bill.id}` },
      { accountId: bankAccountId, debitCents: 0, creditCents: bill.amountCents, description: `Payment — bill #${bill.id}` },
    ],
  });
  const posted = await journalPost(entry.id);

  const updated = await db
    .updateTable('bills')
    .set({ status: 'paid', paymentJournalEntryId: posted.id })
    .where('id', '=', id)
    .returningAll()
    .executeTakeFirstOrThrow();

  return mapBillRow(updated);
}

/** Voids the bill's original GL entry (rather than leaving a posted, orphaned journal entry
 * behind) and removes the bill's own tracking row. */
export async function billsDelete(id: number) {
  const db = getCurrentDb();
  const bill = await billsGet(id);
  if (bill.status !== 'unpaid') throw new Error('Only unpaid bills can be deleted (void the payment first if needed).');
  if (bill.billJournalEntryId) await journalVoid(bill.billJournalEntryId);
  await db.deleteFrom('bills').where('id', '=', id).execute();
  return { deleted: true } as const;
}
