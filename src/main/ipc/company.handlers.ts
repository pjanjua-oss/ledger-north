import type { BrowserWindow } from 'electron';
import { companyCreateSchema, companyUpdateSchema } from '@shared/validation/schemas';
import { createCompany, getCurrentDb, listRecentCompanies, openCompany, saveCompanyAs } from '../companyFile';
import { mapCompanyInfoRow } from '../db/mappers';
import { refreshMenu } from '../menu';
import { getLicenseStatus } from '../licensing/license';

/** The renderer already blocks unlicensed installs from reaching this point, but every path
 * that opens or creates a real company file re-checks here too, since the main process — not
 * renderer state — is what actually needs to enforce this. */
function requireLicensed(): void {
  const status = getLicenseStatus();
  if (!status.licensed) throw new Error(status.error ?? 'This install is not licensed.');
}

export async function companyGet() {
  const db = getCurrentDb();
  const row = await db.selectFrom('companyInfo').selectAll().where('id', '=', 1).executeTakeFirstOrThrow();
  return mapCompanyInfoRow(row);
}

export async function companyUpdate(input: unknown) {
  const { hstQuickMethodEnabled, ...rest } = companyUpdateSchema.parse(input);
  const patch = { ...rest, ...(hstQuickMethodEnabled !== undefined ? { hstQuickMethodEnabled: hstQuickMethodEnabled ? 1 : 0 } : {}) };
  const db = getCurrentDb();
  if (Object.keys(patch).length > 0) {
    await db.updateTable('companyInfo').set(patch).where('id', '=', 1).execute();
  }
  return companyGet();
}

export async function companyCreateHandler(window: BrowserWindow, input: unknown) {
  requireLicensed();
  const payload = companyCreateSchema.parse(input);
  const result = await createCompany(window, payload);
  if (!result) return { created: false as const };
  refreshMenu(window);
  return { created: true as const, filePath: result.filePath, company: await companyGet() };
}

export async function companyOpenHandler(window: BrowserWindow, filePath?: string) {
  requireLicensed();
  const result = await openCompany(window, filePath);
  if (!result) return { opened: false as const };
  refreshMenu(window);
  return { opened: true as const, filePath: result.filePath, company: await companyGet() };
}

export async function companyListRecentHandler() {
  return listRecentCompanies();
}

export async function companySaveAsHandler(window: BrowserWindow) {
  const result = await saveCompanyAs(window);
  if (!result) return { saved: false as const };
  refreshMenu(window);
  return { saved: true as const, filePath: result.filePath, company: await companyGet() };
}
