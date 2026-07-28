import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

// Parameters are passed via a JSON file (read by the script below) rather than as PowerShell
// command-line arguments — a dash surrounded by spaces (e.g. "Form Title - please complete", or
// anything a client typed in) can get misread by PowerShell's OWN argv parser for -File scripts
// as the start of a new switch, silently corrupting the value. A file has no such ambiguity.
const SCRIPT = `
param([Parameter(Mandatory=$true)][string]$ParamsFile)
try {
  $p = Get-Content -Raw -Path $ParamsFile | ConvertFrom-Json
  $outlook = New-Object -ComObject Outlook.Application
  $mail = $outlook.CreateItem(0)
  $mail.To = $p.toEmail
  $mail.Subject = $p.subject
  $mail.Body = $p.body
  $mail.Attachments.Add($p.pdfPath) | Out-Null
  $mail.Display()
  Write-Output "OK"
} catch {
  Write-Error $_.Exception.Message
  exit 1
} finally {
  if ($outlook) { [System.Runtime.Interopservices.Marshal]::ReleaseComObject($outlook) | Out-Null }
}
`;

/**
 * Drives Outlook via COM automation (through a generated PowerShell helper script) to open a new
 * draft email with the PDF genuinely attached — Display(), never Send(), so the user reviews and
 * sends it themselves. Only works if Outlook (desktop) is installed and registered as a COM
 * server; callers should show a clear fallback message on failure (attach the file manually).
 */
export function composeOutlookEmailWithAttachment(pdfPath: string, toEmail: string, subject: string, body: string): Promise<void> {
  const scriptPath = path.join(os.tmpdir(), `pj-outlook-${crypto.randomUUID()}.ps1`);
  const paramsPath = path.join(os.tmpdir(), `pj-outlook-params-${crypto.randomUUID()}.json`);
  fs.writeFileSync(scriptPath, SCRIPT, 'utf-8');
  // Windows PowerShell 5.1's Get-Content auto-detects encoding from a BOM; without one it falls
  // back to the system ANSI codepage, mangling any non-ASCII character (em dashes, accented
  // names) into garbage. Prepending ﻿ makes Node emit a UTF-8 BOM so it decodes correctly.
  fs.writeFileSync(paramsPath, '﻿' + JSON.stringify({ pdfPath, toEmail, subject, body }), 'utf-8');

  function cleanup() {
    fs.rm(scriptPath, { force: true }, () => {});
    fs.rm(paramsPath, { force: true }, () => {});
  }

  return new Promise((resolve, reject) => {
    execFile('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath, '-ParamsFile', paramsPath], { timeout: 20_000 }, (error, _stdout, stderr) => {
      cleanup();
      if (error) {
        reject(new Error(stderr.trim() || error.message || 'Outlook automation failed.'));
        return;
      }
      resolve();
    });
  });
}
