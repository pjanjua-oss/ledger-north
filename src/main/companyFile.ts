import { app, dialog, type BrowserWindow } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { openCompanyDatabase, closeCompanyDatabase, type CompanyConnection } from './db/connection';
import type { AppDb } from './db/schema';
import { seedGifiCodes } from './db/seeds/gifi_codes.seed';
import { getCoaTemplate, seedChartOfAccounts } from './db/seeds/coaTemplates';
import { seedCategoryRules } from './db/seeds/categoryRules.seed';

let currentConnection: CompanyConnection | null = null;

export function getCurrentConnection(): CompanyConnection {
  if (!currentConnection) throw new Error('No company file is open. Create or open a company first.');
  return currentConnection;
}

export function getCurrentDb(): AppDb {
  return getCurrentConnection().db;
}

export function getCurrentFilePath(): string | null {
  return currentConnection?.filePath ?? null;
}

export function isCompanyOpen(): boolean {
  return currentConnection !== null;
}

export function closeCompany(): void {
  if (currentConnection) {
    closeCompanyDatabase(currentConnection);
    currentConnection = null;
  }
}

function recentsFilePath(): string {
  return path.join(app.getPath('userData'), 'recent-companies.json');
}

export function listRecentCompanies(): string[] {
  try {
    const raw = fs.readFileSync(recentsFilePath(), 'utf-8');
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((p): p is string => typeof p === 'string' && fs.existsSync(p));
  } catch {
    return [];
  }
}

function addRecentCompany(filePath: string): void {
  const existing = listRecentCompanies().filter((p) => p !== filePath);
  const updated = [filePath, ...existing].slice(0, 10);
  fs.mkdirSync(path.dirname(recentsFilePath()), { recursive: true });
  fs.writeFileSync(recentsFilePath(), JSON.stringify(updated, null, 2), 'utf-8');
}

export interface CreateCompanyInput {
  legalName: string;
  fiscalYearEndMonth: number;
  fiscalYearEndDay: number;
  baseCurrency: string;
  businessNumber?: string | null;
  businessType?: string | null;
  coaTemplateId?: string | null;
}

/** Every new client gets their own folder under Documents/Ledgerly Books Clients/<Client Name>/,
 * so files stay organized by client without the accountant having to think about it — they can
 * still pick a different location in the save dialog that opens next. */
function defaultClientFilePath(legalName: string): string {
  const safeName = legalName.replace(/[\\/:*?"<>|]/g, '').trim() || 'Company';
  const clientFolder = path.join(app.getPath('documents'), 'Ledgerly Books Clients', safeName);
  fs.mkdirSync(clientFolder, { recursive: true });
  return path.join(clientFolder, `${safeName}.company`);
}

export async function createCompany(
  window: BrowserWindow,
  input: CreateCompanyInput,
): Promise<{ filePath: string } | null> {
  const result = await dialog.showSaveDialog(window, {
    title: 'Create Company File',
    defaultPath: defaultClientFilePath(input.legalName),
    filters: [{ name: 'Company File', extensions: ['company'] }],
  });
  if (result.canceled || !result.filePath) return null;

  if (currentConnection) closeCompanyDatabase(currentConnection);
  currentConnection = openCompanyDatabase(result.filePath);
  const { db } = currentConnection;

  await db
    .insertInto('companyInfo')
    .values({
      id: 1,
      legalName: input.legalName,
      displayName: null,
      fiscalYearEndMonth: input.fiscalYearEndMonth,
      fiscalYearEndDay: input.fiscalYearEndDay,
      baseCurrency: input.baseCurrency,
      businessNumber: input.businessNumber ?? null,
      businessType: input.businessType ?? null,
    })
    .execute();

  await seedGifiCodes(db);
  if (input.coaTemplateId) {
    const template = getCoaTemplate(input.coaTemplateId);
    if (template) {
      await seedChartOfAccounts(db, template);
      await seedCategoryRules(db);
    }
  }

  addRecentCompany(result.filePath);
  return { filePath: result.filePath };
}

export async function openCompany(window: BrowserWindow, filePath?: string): Promise<{ filePath: string } | null> {
  let targetPath = filePath;
  if (!targetPath) {
    const result = await dialog.showOpenDialog(window, {
      title: 'Open Company File',
      properties: ['openFile'],
      filters: [{ name: 'Company File', extensions: ['company'] }],
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    targetPath = result.filePaths[0];
  }
  if (!fs.existsSync(targetPath)) {
    throw new Error(`Company file not found: ${targetPath}`);
  }

  if (currentConnection) closeCompanyDatabase(currentConnection);
  currentConnection = openCompanyDatabase(targetPath);
  addRecentCompany(targetPath);
  return { filePath: targetPath };
}

/**
 * Backs up the currently open company file to a new location the user picks, then switches to
 * editing that copy (standard "Save As" behavior) — handy for starting a new fiscal year's file
 * from an existing one, or setting up a second client from a template client.
 */
export async function saveCompanyAs(window: BrowserWindow): Promise<{ filePath: string } | null> {
  if (!currentConnection) throw new Error('No company file is open.');

  const currentDir = path.dirname(currentConnection.filePath);
  const currentBaseName = path.basename(currentConnection.filePath, '.company');
  const result = await dialog.showSaveDialog(window, {
    title: 'Save Company As',
    defaultPath: path.join(currentDir, `${currentBaseName} copy.company`),
    filters: [{ name: 'Company File', extensions: ['company'] }],
  });
  if (result.canceled || !result.filePath) return null;

  await currentConnection.sqlite.backup(result.filePath);
  closeCompanyDatabase(currentConnection);
  currentConnection = openCompanyDatabase(result.filePath);
  addRecentCompany(result.filePath);
  return { filePath: result.filePath };
}
