import { Menu, type BrowserWindow, type MenuItemConstructorOptions } from 'electron';
import {
  closeCompany,
  getCurrentDb,
  getCurrentFilePath,
  isCompanyOpen,
  listRecentCompanies,
  openCompany,
  saveCompanyAs,
} from './companyFile';
import { mapCompanyInfoRow } from './db/mappers';

/** Pushes the current company state to the renderer whenever it changes from a menu action
 * (rather than a renderer-initiated IPC call, which already knows its own result). */
async function notifyRendererOfCompanyChange(window: BrowserWindow): Promise<void> {
  if (!isCompanyOpen()) {
    window.webContents.send('company:changed', { opened: false, filePath: null, company: null });
    return;
  }
  try {
    const db = getCurrentDb();
    const row = await db.selectFrom('companyInfo').selectAll().where('id', '=', 1).executeTakeFirstOrThrow();
    window.webContents.send('company:changed', {
      opened: true,
      filePath: getCurrentFilePath(),
      company: mapCompanyInfoRow(row),
    });
  } catch (err) {
    console.error('[menu] failed to refresh company after change', err);
  }
}

/** Rebuilds and applies the app menu — call after any action that changes which company is open
 * or the recent-files list, so "Open Recent" and enabled/disabled state stay current. */
export function refreshMenu(window: BrowserWindow): void {
  const recents = listRecentCompanies();
  const companyOpen = isCompanyOpen();

  const fileMenu: MenuItemConstructorOptions = {
    label: 'File',
    submenu: [
      {
        label: 'New Company…',
        accelerator: 'CmdOrCtrl+N',
        click: () => window.webContents.send('menu:triggerNewCompany'),
      },
      {
        label: 'Open Company…',
        accelerator: 'CmdOrCtrl+O',
        click: async () => {
          const result = await openCompany(window);
          if (result) await notifyRendererOfCompanyChange(window);
          refreshMenu(window);
        },
      },
      {
        label: 'Open Recent',
        enabled: recents.length > 0,
        submenu: recents.map(
          (filePath): MenuItemConstructorOptions => ({
            label: filePath,
            click: async () => {
              await openCompany(window, filePath);
              await notifyRendererOfCompanyChange(window);
              refreshMenu(window);
            },
          }),
        ),
      },
      { type: 'separator' },
      {
        label: 'Save Company As…',
        accelerator: 'CmdOrCtrl+Shift+S',
        enabled: companyOpen,
        click: async () => {
          const result = await saveCompanyAs(window);
          if (result) await notifyRendererOfCompanyChange(window);
          refreshMenu(window);
        },
      },
      {
        label: 'Close Company',
        enabled: companyOpen,
        click: async () => {
          closeCompany();
          await notifyRendererOfCompanyChange(window);
          refreshMenu(window);
        },
      },
      { type: 'separator' },
      { role: 'quit' },
    ],
  };

  const template: MenuItemConstructorOptions[] = [
    fileMenu,
    { role: 'editMenu' },
    { role: 'viewMenu' },
    { role: 'windowMenu' },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
