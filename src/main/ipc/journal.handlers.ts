import { newJournalEntrySchema, setLineTaxCodeSchema, setManualHstSchema, updateJournalEntrySchema } from '@shared/validation/schemas';
import { validateJournalEntryForPosting, validateJournalEntryLines, isDateInLockedPeriod } from '@shared/domain/ledger/postJournalEntry';
import { getCurrentDb } from '../companyFile';
import { getAllAccounts, getAllFiscalPeriods, getAllJournalEntriesWithLines, getJournalEntryById } from '../db/queries';

export interface JournalListFilter {
  dateFrom?: string;
  dateTo?: string;
  status?: string;
  accountId?: number;
}

export async function journalList(filter?: JournalListFilter) {
  const db = getCurrentDb();
  let entries = await getAllJournalEntriesWithLines(db);
  if (filter?.dateFrom) entries = entries.filter((e) => e.entryDate >= filter.dateFrom!);
  if (filter?.dateTo) entries = entries.filter((e) => e.entryDate <= filter.dateTo!);
  if (filter?.status) entries = entries.filter((e) => e.status === filter.status);
  if (filter?.accountId !== undefined) {
    entries = entries.filter((e) => e.lines.some((l) => l.accountId === filter.accountId));
  }
  return entries.sort((a, b) => b.entryDate.localeCompare(a.entryDate) || b.id - a.id);
}

export async function journalGet(id: number) {
  const db = getCurrentDb();
  const entry = await getJournalEntryById(db, id);
  if (!entry) throw new Error(`Journal entry ${id} not found.`);
  return entry;
}

export async function journalCreate(input: unknown) {
  const payload = newJournalEntrySchema.parse(input);
  const db = getCurrentDb();
  const accounts = await getAllAccounts(db);

  const structural = validateJournalEntryLines(payload.lines, accounts);
  if (!structural.ok) throw new Error(structural.error);

  const insertedId = await db.transaction().execute(async (trx) => {
    const entryRow = await trx
      .insertInto('journalEntries')
      .values({
        entryDate: payload.entryDate,
        memo: payload.memo ?? null,
        reference: payload.reference ?? null,
        status: 'draft',
        postedAt: null,
        createdBy: null,
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    for (const [i, line] of payload.lines.entries()) {
      await trx
        .insertInto('journalEntryLines')
        .values({
          journalEntryId: entryRow.id,
          accountId: line.accountId,
          debitCents: line.debitCents,
          creditCents: line.creditCents,
          description: line.description ?? null,
          lineOrder: i,
          taxCode: line.taxCode ?? null,
          manualHstCents: line.manualHstCents ?? null,
        })
        .execute();
    }
    return entryRow.id;
  });

  return journalGet(insertedId);
}

export async function journalPost(id: number) {
  const db = getCurrentDb();
  const entry = await journalGet(id);
  if (entry.status !== 'draft') {
    throw new Error(`Only draft entries can be posted (entry ${id} is ${entry.status}).`);
  }

  const accounts = await getAllAccounts(db);
  const fiscalPeriods = await getAllFiscalPeriods(db);
  const validation = validateJournalEntryForPosting(
    { entryDate: entry.entryDate, lines: entry.lines },
    accounts,
    fiscalPeriods,
  );
  if (!validation.ok) throw new Error(validation.error);

  await db
    .updateTable('journalEntries')
    .set({ status: 'posted', postedAt: new Date().toISOString() })
    .where('id', '=', id)
    .execute();

  return journalGet(id);
}

export async function journalUpdate(input: unknown) {
  const { id, patch } = updateJournalEntrySchema.parse(input);
  const db = getCurrentDb();
  const entry = await journalGet(id);
  if (entry.status !== 'draft') {
    throw new Error(`Only draft entries can be edited (entry ${id} is ${entry.status}).`);
  }

  if (patch.lines) {
    const accounts = await getAllAccounts(db);
    const structural = validateJournalEntryLines(patch.lines, accounts);
    if (!structural.ok) throw new Error(structural.error);
  }

  await db.transaction().execute(async (trx) => {
    const headerPatch: Record<string, unknown> = {};
    if (patch.entryDate !== undefined) headerPatch.entryDate = patch.entryDate;
    if (patch.memo !== undefined) headerPatch.memo = patch.memo;
    if (patch.reference !== undefined) headerPatch.reference = patch.reference;
    if (Object.keys(headerPatch).length > 0) {
      await trx.updateTable('journalEntries').set(headerPatch).where('id', '=', id).execute();
    }

    if (patch.lines) {
      await trx.deleteFrom('journalEntryLines').where('journalEntryId', '=', id).execute();
      for (const [i, line] of patch.lines.entries()) {
        await trx
          .insertInto('journalEntryLines')
          .values({
            journalEntryId: id,
            accountId: line.accountId,
            debitCents: line.debitCents,
            creditCents: line.creditCents,
            description: line.description ?? null,
            lineOrder: i,
            taxCode: line.taxCode ?? null,
            manualHstCents: line.manualHstCents ?? null,
          })
          .execute();
      }
    }
  });

  return journalGet(id);
}

export async function journalVoid(id: number) {
  const db = getCurrentDb();
  const entry = await journalGet(id);
  if (entry.status !== 'posted') {
    throw new Error(`Only posted entries can be voided (entry ${id} is ${entry.status}).`);
  }
  const fiscalPeriods = await getAllFiscalPeriods(db);
  const locked = isDateInLockedPeriod(entry.entryDate, fiscalPeriods);
  if (locked) throw new Error(`Cannot void: fiscal period "${locked.label}" is locked.`);

  await db.updateTable('journalEntries').set({ status: 'void' }).where('id', '=', id).execute();
  return journalGet(id);
}

export async function journalDelete(id: number) {
  const db = getCurrentDb();
  const entry = await journalGet(id);
  if (entry.status !== 'draft') {
    throw new Error(`Only draft entries can be deleted (entry ${id} is ${entry.status}).`);
  }
  await db.deleteFrom('journalEntries').where('id', '=', id).execute();
  return { deleted: true };
}

/** Links the accountant's hand-calculated HST amount to a 'Manual'-tagged line, so it flows into
 * the HST Payable totals instead of sitting excluded/pending forever. */
export async function journalSetManualHst(input: unknown) {
  const { lineId, manualHstCents } = setManualHstSchema.parse(input);
  const db = getCurrentDb();

  const line = await db.selectFrom('journalEntryLines').selectAll().where('id', '=', lineId).executeTakeFirst();
  if (!line) throw new Error(`Journal entry line ${lineId} not found.`);
  if (line.taxCode !== 'Manual') {
    throw new Error('Only lines tagged "Manual HST" can have a manual HST amount entered.');
  }

  await db.updateTable('journalEntryLines').set({ manualHstCents }).where('id', '=', lineId).execute();
  return journalGet(line.journalEntryId);
}

/** Retags a line's HST treatment (or clears it) independent of whether the parent entry is a
 * draft or already posted — this is purely informational metadata for HST reporting, so it isn't
 * gated behind the draft-only edit rules that protect the entry's actual debit/credit history.
 * Switching away from 'Manual' clears any manualHstCents so a stale linked amount can't survive
 * under a different tax code. */
export async function journalSetLineTaxCode(input: unknown) {
  const { lineId, taxCode } = setLineTaxCodeSchema.parse(input);
  const db = getCurrentDb();

  const line = await db.selectFrom('journalEntryLines').selectAll().where('id', '=', lineId).executeTakeFirst();
  if (!line) throw new Error(`Journal entry line ${lineId} not found.`);

  await db
    .updateTable('journalEntryLines')
    .set({ taxCode, manualHstCents: taxCode === 'Manual' ? line.manualHstCents : null })
    .where('id', '=', lineId)
    .execute();
  return journalGet(line.journalEntryId);
}
