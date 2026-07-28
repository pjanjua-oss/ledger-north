import { newAccountSchema, updateAccountSchema } from '@shared/validation/schemas';
import { normalBalanceForType } from '@shared/domain/types';
import { getCurrentDb } from '../companyFile';
import { getAllAccounts } from '../db/queries';
import { mapAccountRow } from '../db/mappers';
import { COA_TEMPLATES, getCoaTemplate, seedChartOfAccounts } from '../db/seeds/coaTemplates';
import { seedCategoryRules } from '../db/seeds/categoryRules.seed';

export interface AccountsListFilter {
  activeOnly?: boolean;
  accountType?: string;
  search?: string;
}

export async function accountsList(filter?: AccountsListFilter) {
  const db = getCurrentDb();
  let all = await getAllAccounts(db);
  if (filter?.activeOnly) all = all.filter((a) => a.isActive);
  if (filter?.accountType) all = all.filter((a) => a.accountType === filter.accountType);
  if (filter?.search) {
    const term = filter.search.toLowerCase();
    all = all.filter((a) => a.code.toLowerCase().includes(term) || a.name.toLowerCase().includes(term));
  }
  return all;
}

export async function accountsGet(id: number) {
  const db = getCurrentDb();
  const row = await db.selectFrom('accounts').selectAll().where('id', '=', id).executeTakeFirst();
  if (!row) throw new Error(`Account ${id} not found.`);
  return mapAccountRow(row);
}

export async function accountsCreate(input: unknown) {
  const payload = newAccountSchema.parse(input);
  const db = getCurrentDb();
  const existing = await db.selectFrom('accounts').select('id').where('code', '=', payload.code).executeTakeFirst();
  if (existing) throw new Error(`Account code ${payload.code} is already in use.`);

  const inserted = await db
    .insertInto('accounts')
    .values({
      code: payload.code,
      name: payload.name,
      accountType: payload.accountType,
      accountSubtype: payload.accountSubtype ?? null,
      // Always derived from accountType — never taken from the client. Every report section
      // depends on this convention being consistent, including contra accounts.
      normalBalance: normalBalanceForType(payload.accountType),
      parentId: payload.parentId ?? null,
      gifiCode: payload.gifiCode ?? null,
      isActive: 1,
      isSystem: 0,
      description: payload.description ?? null,
    })
    .returningAll()
    .executeTakeFirstOrThrow();

  return mapAccountRow(inserted);
}

export async function accountsUpdate(input: unknown) {
  const { id, patch } = updateAccountSchema.parse(input);
  const db = getCurrentDb();

  const updateValues: Record<string, unknown> = {};
  if (patch.name !== undefined) updateValues.name = patch.name;
  if (patch.accountSubtype !== undefined) updateValues.accountSubtype = patch.accountSubtype;
  if (patch.parentId !== undefined) updateValues.parentId = patch.parentId;
  if (patch.gifiCode !== undefined) updateValues.gifiCode = patch.gifiCode;
  if (patch.description !== undefined) updateValues.description = patch.description;
  // accountType is intentionally not editable after creation: it drives normalBalance and every
  // report section total, so changing it would silently reinterpret historical balances.

  if (Object.keys(updateValues).length > 0) {
    await db.updateTable('accounts').set(updateValues).where('id', '=', id).execute();
  }
  return accountsGet(id);
}

export async function accountsDeactivate(id: number) {
  const db = getCurrentDb();
  await db.updateTable('accounts').set({ isActive: 0 }).where('id', '=', id).execute();
  return accountsGet(id);
}

export async function accountsSeedFromTemplate(templateId: string) {
  const template = getCoaTemplate(templateId);
  if (!template) throw new Error(`Unknown chart of accounts template: ${templateId}`);
  const db = getCurrentDb();
  await seedChartOfAccounts(db, template);
  await seedCategoryRules(db);
  return getAllAccounts(db);
}

export async function accountsListTemplates() {
  return COA_TEMPLATES.map((t) => ({ id: t.id, label: t.label, description: t.description }));
}
