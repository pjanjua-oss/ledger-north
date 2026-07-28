import { dialog, type BrowserWindow } from 'electron';
import fs from 'node:fs';

export interface ReadCsvFileResult {
  loaded: boolean;
  fileName?: string;
  content?: string;
}

/** Opens a native file picker and reads the chosen CSV/TSV as text — parsing happens in the renderer. */
export async function bankImportReadCsvFile(window: BrowserWindow): Promise<ReadCsvFileResult> {
  const result = await dialog.showOpenDialog(window, {
    title: 'Import Bank Transactions',
    properties: ['openFile'],
    filters: [{ name: 'CSV / Text', extensions: ['csv', 'txt'] }],
  });
  if (result.canceled || result.filePaths.length === 0) return { loaded: false };

  const filePath = result.filePaths[0];
  // Excel's "CSV UTF-8" export prepends a BOM, which otherwise breaks date parsing on row one.
  const BOM = String.fromCharCode(0xfeff);
  const content = fs.readFileSync(filePath, 'utf-8').replace(new RegExp(`^${BOM}`), '');
  return { loaded: true, fileName: filePath.split(/[\\/]/).pop() ?? filePath, content };
}
