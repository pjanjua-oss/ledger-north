import { app, BrowserWindow, shell } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { registerIpcHandlers } from './ipc/registerHandlers';
import { refreshMenu } from './menu';
import { setupAutoUpdater } from './updater';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const APP_ROOT = path.join(__dirname, '../..');
const VITE_DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL;
const RENDERER_DIST = path.join(APP_ROOT, 'dist');

let mainWindow: BrowserWindow | null = null;

process.on('uncaughtException', (err) => {
  console.error('[main] uncaughtException', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[main] unhandledRejection', reason);
});

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    title: 'PJ Business Suite Canada - Version 1.0 Alpha',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(RENDERER_DIST, 'index.html'));
  }

  // Forward renderer console output to this terminal so errors are visible without opening DevTools manually.
  mainWindow.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    console.log(`[renderer:${level}] ${message} (${sourceId}:${line})`);
  });

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    console.error('[main] render-process-gone', details);
  });

  // Links with target="_blank" (WhatsApp, email, website) open in the user's real browser
  // instead of a blocked/blank Electron window.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('mailto:')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('close', () => console.log('[main] window "close" event fired'));
  mainWindow.on('closed', () => console.log('[main] window "closed" event fired'));

  registerIpcHandlers(mainWindow);
  refreshMenu(mainWindow);
  setupAutoUpdater(mainWindow);
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  console.log('[main] window-all-closed event fired');
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => console.log('[main] before-quit event fired'));

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
