# Personnel Expense Tracker and Recorder

A mobile-first, installable expense app. Everything — entries, receipt photos, the
categorization rules it learns from you — lives in IndexedDB on the phone. There is no
server, no account, and no network call at runtime.

## Running it

```bash
npm install
npm run dev
```

Open the printed URL on the phone (same Wi-Fi), then **Add to Home Screen**. It runs
full-screen and works offline after the first load.

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on port 5180 |
| `npm run build` | Type-check, bundle, and generate the service worker into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run icons` | Regenerate `public/icons/*.png` from `scripts/make-icons.mjs` |

To install it on a phone properly (service worker, install prompt), serve `dist/` over
HTTPS or `localhost` — browsers refuse to register a service worker over plain HTTP on a
LAN address.

## What it records

- **Expenses** — amount, merchant, date, category, payment method, note, billable and
  reimbursed flags, and a receipt photo.
- **Mileage** — distance, from/to, and a per-km rate; the total is computed for you.
- **Per diems** — days × daily rate.

### Sales tax

Amounts default to *tax included* (what the receipt says). The app splits each purchase
into net / recoverable GST-HST-QST / non-recoverable PST-RST, using the province on the
entry. Only the GST/HST (and QST, which registrants can also recover) is reported as an
input tax credit; PST and RST stay in the expense. Rounding is applied to the tax
components and the remainder goes to net, so the parts always add back to the total.

Rates live in [`src/domain/tax.ts`](src/domain/tax.ts) and are current as of the
2025-04-01 Nova Scotia reduction to 14%. They're per-entry, so an out-of-date default is
always visible and overridable before saving.

### Auto-categorization

Two layers, checked in order ([`src/domain/categorize.ts`](src/domain/categorize.ts)):

1. **What you've taught this device.** Every save records a merchant fingerprint →
   category mapping. Correcting a category retrains it immediately, and a correction to a
   *different* category resets the count rather than fighting the old one for several
   entries.
2. **A built-in keyword table** of ~250 Canadian merchants and generic terms — Tim
   Hortons, Petro-Canada, Impark, Rogers, Purolator, Hydro One, and so on.

The fingerprint strips terminal noise before matching, so `Joe's Corner Store`,
`JOES CORNER STORE POS 8812`, and `JOES CORNER STORE #22` all resolve to the same rule.
The suggestion follows you as you type and stops the moment you pick a category yourself.
Everything the device has learned is listed in Settings, where you can forget any rule.

## Exports

- **CSV** — one row per entry with the full tax split, for a bookkeeper or a spreadsheet.
- **PDF** — a report with a category summary and an itemized table, for a given range.
- **JSON backup** — everything, optionally including receipt photos, restorable on
  another device.

On a phone these open the share sheet; on a desktop they download. Since data is local
only, **the backup is the only copy** — clearing the browser's site data for this app
erases everything.

## Layout

```
src/
  domain/      types, tax split, categories, the categorizer, reporting, exports
  data/        IndexedDB repositories and the React store
  screens/     Add, Entries, Reports, Settings
  components/  category picker, receipt field, entry detail sheet
  lib/         image compression, backup/restore
scripts/       PNG icon generator (no image dependency)
```

## Notes

- CRA per-km defaults (72¢ on the first 5,000 km, 66¢ after) are the 2025 automobile
  allowance limits. Confirm the current year's rate in Settings before filing.
- Meals & Entertainment is scored at 50% deductible in reports; every other category is
  100%. Adjust in [`src/domain/categories.ts`](src/domain/categories.ts).
- Receipt photos are downscaled to 1600px and re-encoded as JPEG before storing.
- The app can be wrapped as a real Android APK later with Capacitor without touching
  application code; nothing here depends on browser-only APIs beyond IndexedDB, the file
  input, and the share sheet.
