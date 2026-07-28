import { dialog, type BrowserWindow } from 'electron';
import fs from 'node:fs';

export interface ReadIifFileResult {
  loaded: boolean;
  fileName?: string;
  content?: string;
}

/** Opens a native file picker and reads the chosen QuickBooks IIF export as text — parsing
 * happens in the renderer via the shared parseIif() function. */
export async function qbImportReadIifFile(window: BrowserWindow): Promise<ReadIifFileResult> {
  const result = await dialog.showOpenDialog(window, {
    title: 'Import from QuickBooks (IIF)',
    properties: ['openFile'],
    filters: [{ name: 'QuickBooks IIF', extensions: ['iif', 'txt'] }],
  });
  if (result.canceled || result.filePaths.length === 0) return { loaded: false };

  const filePath = result.filePaths[0];
  const BOM = String.fromCharCode(0xfeff);
  const content = fs.readFileSync(filePath, 'utf-8').replace(new RegExp(`^${BOM}`), '');
  return { loaded: true, fileName: filePath.split(/[\\/]/).pop() ?? filePath, content };
}
