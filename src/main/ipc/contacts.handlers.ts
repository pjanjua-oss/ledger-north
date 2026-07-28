import { saveContactSchema } from '@shared/validation/schemas';
import { getCurrentDb } from '../companyFile';
import { getAllCustomers, getAllVendors } from '../db/queries';
import { mapContactRow } from '../db/mappers';

export async function customersList() {
  const db = getCurrentDb();
  return getAllCustomers(db);
}

export async function customersSave(input: unknown) {
  const payload = saveContactSchema.parse(input);
  const db = getCurrentDb();
  if (payload.id) {
    await db
      .updateTable('customers')
      .set({ name: payload.name, email: payload.email, phone: payload.phone, address: payload.address, notes: payload.notes })
      .where('id', '=', payload.id)
      .execute();
    const row = await db.selectFrom('customers').selectAll().where('id', '=', payload.id).executeTakeFirstOrThrow();
    return mapContactRow(row);
  }
  const inserted = await db
    .insertInto('customers')
    .values({ name: payload.name, email: payload.email, phone: payload.phone, address: payload.address, notes: payload.notes, isActive: 1 })
    .returningAll()
    .executeTakeFirstOrThrow();
  return mapContactRow(inserted);
}

export async function customersDeactivate(id: number) {
  const db = getCurrentDb();
  await db.updateTable('customers').set({ isActive: 0 }).where('id', '=', id).execute();
  const row = await db.selectFrom('customers').selectAll().where('id', '=', id).executeTakeFirstOrThrow();
  return mapContactRow(row);
}

export async function vendorsList() {
  const db = getCurrentDb();
  return getAllVendors(db);
}

export async function vendorsSave(input: unknown) {
  const payload = saveContactSchema.parse(input);
  const db = getCurrentDb();
  if (payload.id) {
    await db
      .updateTable('vendors')
      .set({ name: payload.name, email: payload.email, phone: payload.phone, address: payload.address, notes: payload.notes })
      .where('id', '=', payload.id)
      .execute();
    const row = await db.selectFrom('vendors').selectAll().where('id', '=', payload.id).executeTakeFirstOrThrow();
    return mapContactRow(row);
  }
  const inserted = await db
    .insertInto('vendors')
    .values({ name: payload.name, email: payload.email, phone: payload.phone, address: payload.address, notes: payload.notes, isActive: 1 })
    .returningAll()
    .executeTakeFirstOrThrow();
  return mapContactRow(inserted);
}

export async function vendorsDeactivate(id: number) {
  const db = getCurrentDb();
  await db.updateTable('vendors').set({ isActive: 0 }).where('id', '=', id).execute();
  const row = await db.selectFrom('vendors').selectAll().where('id', '=', id).executeTakeFirstOrThrow();
  return mapContactRow(row);
}
