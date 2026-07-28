import { app } from 'electron';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/** Must match the --product= value used when issuing keys with generate-license.js. */
const PRODUCT_ID = 'pj-accounting';

/** Public half of the Ed25519 keypair generated once in the separate "Software Licensing"
 * folder (kept outside this repo). This half can only verify signatures, never create them,
 * so it is safe to ship inside the installed app. */
const PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEARb7mM3NW/taKkh4NtzdiIpA1TtfCc0RMWr+AB4b9d7c=
-----END PUBLIC KEY-----
`;

interface LicensePayload {
  customer: string;
  product: string;
  issued: string;
  expires: string | null;
}

export interface LicenseStatus {
  licensed: boolean;
  customer?: string;
  expires?: string | null;
  error?: string;
}

function licenseFilePath(): string {
  return path.join(app.getPath('userData'), 'license.json');
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Verifies a license key's signature, product match, and expiry. Never throws — bad input
 * (garbage string, wrong product, tampered signature, expired date) all resolve to a status
 * with `licensed: false` and a human-readable `error`. */
export function verifyLicenseKey(key: string): LicenseStatus {
  const parts = key.trim().split('.');
  if (parts.length !== 2) return { licensed: false, error: 'That doesn’t look like a valid license key.' };
  const [payloadB64, sigB64] = parts;
  let payload: LicensePayload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));
  } catch {
    return { licensed: false, error: 'That doesn’t look like a valid license key.' };
  }
  let signatureValid: boolean;
  try {
    const publicKey = crypto.createPublicKey(PUBLIC_KEY_PEM);
    signatureValid = crypto.verify(null, Buffer.from(JSON.stringify(payload)), publicKey, Buffer.from(sigB64, 'base64url'));
  } catch {
    return { licensed: false, error: 'That doesn’t look like a valid license key.' };
  }
  if (!signatureValid) return { licensed: false, error: 'This license key is not valid.' };
  if (payload.product !== PRODUCT_ID) return { licensed: false, error: 'This license key is for a different product.' };
  if (payload.expires && payload.expires < todayIso()) {
    return { licensed: false, customer: payload.customer, expires: payload.expires, error: `This license expired on ${payload.expires}.` };
  }
  return { licensed: true, customer: payload.customer, expires: payload.expires };
}

/** Reads whatever key is currently stored for this install (if any) and re-verifies it fresh
 * every time, so an expiry date that has since passed is caught even without reactivating. */
export function getLicenseStatus(): LicenseStatus {
  let stored: { key?: string };
  try {
    stored = JSON.parse(fs.readFileSync(licenseFilePath(), 'utf-8'));
  } catch {
    return { licensed: false, error: 'No license activated yet.' };
  }
  if (!stored.key) return { licensed: false, error: 'No license activated yet.' };
  return verifyLicenseKey(stored.key);
}

/** Validates a key and, only if valid, persists it to userData so future launches stay
 * activated without asking again (until/unless it expires). */
export function activateLicense(key: string): LicenseStatus {
  const status = verifyLicenseKey(key);
  if (!status.licensed) return status;
  const filePath = licenseFilePath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify({ key: key.trim() }, null, 2), 'utf-8');
  return status;
}
