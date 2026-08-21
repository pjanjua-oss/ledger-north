# Personnel Expense Tracker and Recorder

A mobile-first, installable expense app. Everything — entries, receipt photos, the
categorization rules it learns from you — lives in IndexedDB on the phone. There is no
server, no account, and no network call at runtime.

## Running it

Double-click **Expense Tracker** on the Desktop. The app opens in its own window — no
address bar, no tabs — and a minimised console sits in the taskbar behind it. That console
is the server: leave it running, and close it when you want to stop the app.

If the Desktop shortcuts are missing, `npm run shortcuts` recreates them. They point at
**`Start Expense Tracker.bat`** and **`Start for iPhone.bat`** in this folder, which work
the same way if you'd rather run them directly.

For the phone, double-click **`Start for iPhone.bat`** instead — see
[Getting it onto an iPhone](#getting-it-onto-an-iphone) below.

From a terminal, the equivalent is:

```bash
npm install
npm run dev
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on port 5180 (HTTP, desktop testing) |
| `npm run dev:https` | Same, over HTTPS on the LAN — **this is the one for the iPhone** |
| `npm run build` | Type-check, bundle, and generate the service worker into `dist/` |
| `npm run preview:https` | Serve the built output over HTTPS, closest to what ships |
| `npm run icons` | Regenerate `public/icons/*.png` from `scripts/make-icons.mjs` |

## Getting it onto an iPhone

Double-click **Expense Tracker (iPhone)** on the Desktop (or run `npm run dev:https`).

It prints a `https://192.168.x.x:5180/` address. Open that in **Safari** on the phone —
Chrome and Firefox on iOS can't install web apps, only Safari can. Safari will warn about
the self-signed certificate: *Show Details* → *visit this website*. Then **Share → Add to
Home Screen**.

Installing is not cosmetic on iOS. Safari deletes a site's IndexedDB after **seven days**
without a visit; adding it to the Home Screen and letting it request persistent storage is
what prevents your expense history from evaporating. The app checks this on launch, nags
once with the install instructions, and shows the current state under
Settings → Storage safety. Keep backups regardless.

For something permanent, build and host `dist/` on any static HTTPS host; no server-side
component is needed.

### What the iOS support actually involves

| iOS behaviour | How the app handles it |
| --- | --- |
| Never fires `beforeinstallprompt` | Detects iOS Safari and shows Add-to-Home-Screen instructions instead of an install button |
| Evicts IndexedDB after 7 idle days | Requests persistent storage on launch, reports status in Settings |
| Ignores `<a download>` | Exports go through the share sheet; if that's refused, the file opens in a tab |
| `navigator.share` needs fresh user activation | The PDF engine is prefetched on the Reports screen so the tap isn't spent waiting on a 350 kB import |
| Camera gives HEIC | Re-encoded to JPEG so exported receipts open outside Apple's ecosystem |
| EXIF-rotated photos | `imageOrientation: 'from-image'`, with an `<img>` decode fallback for older WebKit |
| `capture` hides the photo library | Separate "Take photo" and "Choose photo" controls |
| Keyboard strands `position: fixed` | The tab bar hides while an input is focused, driven by `visualViewport` |
| Notch and home indicator | `viewport-fit=cover` plus safe-area insets on the header and tab bar |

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
erases everything, and on an uninstalled iOS site that clearing happens on its own after a
week.

## Layout

```
src/
  domain/      types, tax split, categories, the categorizer, reporting, exports
  data/        IndexedDB repositories and the React store
  screens/     Add, Entries, Reports, Settings
  components/  category picker, receipt field, entry detail sheet
  lib/         image compression, backup/restore, iOS capability checks
scripts/       PNG icon generator (no image dependency), HTTPS dev server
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
