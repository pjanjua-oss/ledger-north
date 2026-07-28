import { normalBalanceForType, type AccountType } from '@shared/domain/types';
import type { AppDb } from './schema';

/** Finds an account by exact name (case-insensitive) and type, creating it with a sensible
 * default code and GIFI mapping if this company doesn't have one yet (e.g. a blank company, or
 * one where the accountant renamed/removed the template default). Used by features (Payroll,
 * Purchases) that need a specific GL account to always exist before posting to it. */
export async function ensureAccountByName(
  db: AppDb,
  name: string,
  accountType: AccountType,
  fallbackCode: string,
  gifiCode: string,
  accountSubtype: string,
): Promise<number> {
  const existing = await db
    .selectFrom('accounts')
    .select('id')
    .where('name', 'like', name)
    .where('accountType', '=', accountType)
    .executeTakeFirst();
  if (existing) return existing.id;

  const inserted = await db
    .insertInto('accounts')
    .values({
      code: fallbackCode,
      name,
      accountType,
      accountSubtype,
      normalBalance: normalBalanceForType(accountType),
      parentId: null,
      gifiCode,
      isActive: 1,
      isSystem: 1,
      description: 'Auto-created for posting.',
    })
    .onConflict((oc) => oc.column('code').doNothing())
    .returningAll()
    .executeTakeFirst();

  if (inserted) return inserted.id;
  const row = await db.selectFrom('accounts').select('id').where('code', '=', fallbackCode).executeTakeFirstOrThrow();
  return row.id;
}
