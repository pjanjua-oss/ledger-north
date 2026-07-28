import { ipcMain, type BrowserWindow } from 'electron';
import type { Result } from '@shared/domain/types';
import * as companyHandlers from './company.handlers';
import * as accountsHandlers from './accounts.handlers';
import * as gifiHandlers from './gifi.handlers';
import * as journalHandlers from './journal.handlers';
import * as reportsHandlers from './reports.handlers';
import * as fiscalPeriodsHandlers from './fiscalPeriods.handlers';
import * as categoryRulesHandlers from './categoryRules.handlers';
import * as bankImportHandlers from './bankImport.handlers';
import * as clientsHandlers from './clients.handlers';
import * as payrollHandlers from './payroll.handlers';
import * as contactsHandlers from './contacts.handlers';
import * as billsHandlers from './bills.handlers';
import * as formsHandlers from './forms.handlers';
import * as licenseHandlers from './license.handlers';
import * as qbImportHandlers from './qbImport.handlers';
import { checkForUpdatesNow, quitAndInstallUpdate } from '../updater';

async function toResult<T>(fn: () => Promise<T> | T): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (err) {
    console.error('[ipc-error]', err instanceof Error ? err.stack ?? err.message : err);
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/** Wires every renderer-facing IPC channel. Every mutating handler validates via zod inside the
 * handler itself and returns a Result rather than throwing across the IPC boundary. */
export function registerIpcHandlers(mainWindow: BrowserWindow): void {
  ipcMain.handle('license:status', () => toResult(() => licenseHandlers.licenseStatus()));
  ipcMain.handle('license:activate', (_e, input) => toResult(() => licenseHandlers.licenseActivate(input)));

  ipcMain.handle('company:get', () => toResult(() => companyHandlers.companyGet()));
  ipcMain.handle('company:update', (_e, input) => toResult(() => companyHandlers.companyUpdate(input)));
  ipcMain.handle('company:create', (_e, input) => toResult(() => companyHandlers.companyCreateHandler(mainWindow, input)));
  ipcMain.handle('company:open', (_e, filePath) => toResult(() => companyHandlers.companyOpenHandler(mainWindow, filePath)));
  ipcMain.handle('company:listRecent', () => toResult(() => companyHandlers.companyListRecentHandler()));
  ipcMain.handle('company:saveAs', () => toResult(() => companyHandlers.companySaveAsHandler(mainWindow)));

  ipcMain.handle('fiscalPeriods:list', () => toResult(() => fiscalPeriodsHandlers.fiscalPeriodsList()));
  ipcMain.handle('fiscalPeriods:create', (_e, input) => toResult(() => fiscalPeriodsHandlers.fiscalPeriodsCreate(input)));
  ipcMain.handle('fiscalPeriods:lock', (_e, id) => toResult(() => fiscalPeriodsHandlers.fiscalPeriodsLock(id)));
  ipcMain.handle('fiscalPeriods:unlock', (_e, id) => toResult(() => fiscalPeriodsHandlers.fiscalPeriodsUnlock(id)));

  ipcMain.handle('accounts:list', (_e, filter) => toResult(() => accountsHandlers.accountsList(filter)));
  ipcMain.handle('accounts:get', (_e, id) => toResult(() => accountsHandlers.accountsGet(id)));
  ipcMain.handle('accounts:create', (_e, input) => toResult(() => accountsHandlers.accountsCreate(input)));
  ipcMain.handle('accounts:update', (_e, input) => toResult(() => accountsHandlers.accountsUpdate(input)));
  ipcMain.handle('accounts:deactivate', (_e, id) => toResult(() => accountsHandlers.accountsDeactivate(id)));
  ipcMain.handle('accounts:seedFromTemplate', (_e, templateId) => toResult(() => accountsHandlers.accountsSeedFromTemplate(templateId)));
  ipcMain.handle('accounts:listTemplates', () => toResult(() => accountsHandlers.accountsListTemplates()));

  ipcMain.handle('gifi:list', (_e, filter) => toResult(() => gifiHandlers.gifiList(filter)));
  ipcMain.handle('gifi:get', (_e, code) => toResult(() => gifiHandlers.gifiGet(code)));
  ipcMain.handle('gifi:createCustom', (_e, input) => toResult(() => gifiHandlers.gifiCreateCustom(input)));
  ipcMain.handle('gifi:update', (_e, input) => toResult(() => gifiHandlers.gifiUpdate(input)));

  ipcMain.handle('journal:list', (_e, filter) => toResult(() => journalHandlers.journalList(filter)));
  ipcMain.handle('journal:get', (_e, id) => toResult(() => journalHandlers.journalGet(id)));
  ipcMain.handle('journal:create', (_e, input) => toResult(() => journalHandlers.journalCreate(input)));
  ipcMain.handle('journal:post', (_e, id) => toResult(() => journalHandlers.journalPost(id)));
  ipcMain.handle('journal:update', (_e, input) => toResult(() => journalHandlers.journalUpdate(input)));
  ipcMain.handle('journal:void', (_e, id) => toResult(() => journalHandlers.journalVoid(id)));
  ipcMain.handle('journal:delete', (_e, id) => toResult(() => journalHandlers.journalDelete(id)));
  ipcMain.handle('journal:setManualHst', (_e, input) => toResult(() => journalHandlers.journalSetManualHst(input)));
  ipcMain.handle('journal:setLineTaxCode', (_e, input) => toResult(() => journalHandlers.journalSetLineTaxCode(input)));

  ipcMain.handle('reports:trialBalance', (_e, input) => toResult(() => reportsHandlers.reportsTrialBalance(input)));
  ipcMain.handle('reports:generalLedger', (_e, input) => toResult(() => reportsHandlers.reportsGeneralLedger(input)));
  ipcMain.handle('reports:incomeStatement', (_e, input) => toResult(() => reportsHandlers.reportsIncomeStatement(input)));
  ipcMain.handle('reports:balanceSheet', (_e, input) => toResult(() => reportsHandlers.reportsBalanceSheet(input)));
  ipcMain.handle('reports:gifiExport', (_e, input) => toResult(() => reportsHandlers.reportsGifiExport(input)));
  ipcMain.handle('reports:gifiExportCsv', (_e, input) => toResult(() => reportsHandlers.reportsGifiExportCsv(mainWindow, input)));
  ipcMain.handle('reports:projections', (_e, input) => toResult(() => reportsHandlers.reportsProjections(input)));
  ipcMain.handle('reports:hstSummary', (_e, input) => toResult(() => reportsHandlers.reportsHstSummary(input)));

  ipcMain.handle('categoryRules:list', () => toResult(() => categoryRulesHandlers.categoryRulesList()));
  ipcMain.handle('categoryRules:create', (_e, input) => toResult(() => categoryRulesHandlers.categoryRulesCreate(input)));
  ipcMain.handle('categoryRules:update', (_e, input) => toResult(() => categoryRulesHandlers.categoryRulesUpdate(input)));
  ipcMain.handle('categoryRules:delete', (_e, id) => toResult(() => categoryRulesHandlers.categoryRulesDelete(id)));

  ipcMain.handle('bankImport:readCsvFile', () => toResult(() => bankImportHandlers.bankImportReadCsvFile(mainWindow)));

  ipcMain.handle('qbImport:readIifFile', () => toResult(() => qbImportHandlers.qbImportReadIifFile(mainWindow)));

  ipcMain.handle('updater:checkForUpdates', () => toResult(() => checkForUpdatesNow()));
  ipcMain.handle('updater:quitAndInstall', () => toResult(() => quitAndInstallUpdate()));

  ipcMain.handle('clients:list', () => toResult(() => clientsHandlers.clientsList()));
  ipcMain.handle('clients:save', (_e, input) => toResult(() => clientsHandlers.clientsSave(input)));
  ipcMain.handle('clients:delete', (_e, id) => toResult(() => clientsHandlers.clientsDelete(id)));

  ipcMain.handle('reminders:list', () => toResult(() => clientsHandlers.remindersList()));
  ipcMain.handle('reminders:save', (_e, input) => toResult(() => clientsHandlers.remindersSave(input)));
  ipcMain.handle('reminders:delete', (_e, id) => toResult(() => clientsHandlers.remindersDelete(id)));

  ipcMain.handle('appointments:list', () => toResult(() => clientsHandlers.appointmentsList()));
  ipcMain.handle('appointments:save', (_e, input) => toResult(() => clientsHandlers.appointmentsSave(input)));
  ipcMain.handle('appointments:delete', (_e, id) => toResult(() => clientsHandlers.appointmentsDelete(id)));
  ipcMain.handle('appointments:snooze', (_e, input) => toResult(() => clientsHandlers.appointmentsSnooze(input)));

  ipcMain.handle('employees:list', () => toResult(() => payrollHandlers.employeesList()));
  ipcMain.handle('employees:get', (_e, id) => toResult(() => payrollHandlers.employeesGet(id)));
  ipcMain.handle('employees:create', (_e, input) => toResult(() => payrollHandlers.employeesCreate(input)));
  ipcMain.handle('employees:update', (_e, input) => toResult(() => payrollHandlers.employeesUpdate(input)));
  ipcMain.handle('employees:deactivate', (_e, id) => toResult(() => payrollHandlers.employeesDeactivate(id)));

  ipcMain.handle('payrollRuns:list', (_e, employeeId) => toResult(() => payrollHandlers.payrollRunsList(employeeId)));
  ipcMain.handle('payrollRuns:get', (_e, id) => toResult(() => payrollHandlers.payrollRunsGet(id)));
  ipcMain.handle('payrollRuns:calculate', (_e, input) => toResult(() => payrollHandlers.payrollRunsCalculate(input)));
  ipcMain.handle('payrollRuns:create', (_e, input) => toResult(() => payrollHandlers.payrollRunsCreate(input)));
  ipcMain.handle('payrollRuns:post', (_e, input) => toResult(() => payrollHandlers.payrollRunsPost(input)));
  ipcMain.handle('payrollRuns:delete', (_e, id) => toResult(() => payrollHandlers.payrollRunsDelete(id)));
  ipcMain.handle('payrollRuns:getPaystub', (_e, id) => toResult(() => payrollHandlers.payrollRunsGetPaystub(id)));

  ipcMain.handle('customers:list', () => toResult(() => contactsHandlers.customersList()));
  ipcMain.handle('customers:save', (_e, input) => toResult(() => contactsHandlers.customersSave(input)));
  ipcMain.handle('customers:deactivate', (_e, id) => toResult(() => contactsHandlers.customersDeactivate(id)));

  ipcMain.handle('vendors:list', () => toResult(() => contactsHandlers.vendorsList()));
  ipcMain.handle('vendors:save', (_e, input) => toResult(() => contactsHandlers.vendorsSave(input)));
  ipcMain.handle('vendors:deactivate', (_e, id) => toResult(() => contactsHandlers.vendorsDeactivate(id)));

  ipcMain.handle('bills:list', () => toResult(() => billsHandlers.billsList()));
  ipcMain.handle('bills:get', (_e, id) => toResult(() => billsHandlers.billsGet(id)));
  ipcMain.handle('bills:create', (_e, input) => toResult(() => billsHandlers.billsCreate(input)));
  ipcMain.handle('bills:pay', (_e, input) => toResult(() => billsHandlers.billsPay(input)));
  ipcMain.handle('bills:delete', (_e, id) => toResult(() => billsHandlers.billsDelete(id)));

  ipcMain.handle('forms:generatePdf', (_e, input) => toResult(() => formsHandlers.formsGeneratePdf(mainWindow, input)));
  ipcMain.handle('forms:emailViaOutlook', (_e, input) => toResult(() => formsHandlers.formsEmailViaOutlook(input)));
  ipcMain.handle('forms:saveToDownloads', (_e, input) => toResult(() => formsHandlers.formsSaveToDownloads(input)));
}
