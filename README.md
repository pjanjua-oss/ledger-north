# Expense Tracker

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
| `npm run dev:https` | Same, over HTTPS on the LAN (port 5181) |
| `npm run build` | Type-check, bundle, and generate the service worker into `dist/` |
| `npm run preview:https` | Serve the built output over HTTPS, closest to what ships |
| `npm run icons` | Re-render the icons from `src/assets/logo.svg` |
| `npm run deploy` | Build and publish to Netlify |

## Getting it onto an iPhone

Double-click **Expense Tracker (iPhone)** on the Desktop (or run `npm run dev:https`).

It prints a `https://192.168.x.x:5181/` address (port 5181, so it can run alongside the desktop server on 5180). Open that in **Safari** on the phone —
Chrome and Firefox on iOS can't install web apps, only Safari can. Safari will warn about
the self-signed certificate: *Show Details* → *visit this website*. Then **Share → Add to
Home Screen**.

Installing is not cosmetic on iOS. Safari deletes a site's IndexedDB after **seven days**
without a visit; adding it to the Home Screen and letting it request persistent storage is
what prevents your expense history from evaporating. The app checks this on launch, nags
once with the install instructions, and shows the current state under
Settings → Storage safety. Keep backups regardless.

### Hosting it properly

The LAN route above needs the PC switched on, a firewall rule, and a certificate warning
every session. Hosting `dist/` on a static HTTPS host removes all three, and the app then
installs from a normal URL and runs with the PC off. There is no server-side component, so
any static host works and the free tier of any of them is ample — the whole app is under
3 MB.

The repo carries [`netlify.toml`](netlify.toml) (build command, caching and security
headers) and a [GitHub Pages workflow](.github/workflows/deploy-pages.yml). For Netlify,
the first deploy is easiest by dragging `dist/` onto <https://app.netlify.com/drop>. After
that, `npm run deploy` publishes an update in one command — it needs
`npx netlify-cli login` once first.

**What "private" means here.** Expense data never leaves the device under any hosting
arrangement; the server only ever holds the app itself. Deploying from a folder or a
private repo keeps the source private too. Putting a login in front of the *page* is a
separate thing and is a paid feature on most hosts — Cloudflare Pages with Cloudflare
Access is the usual free way to get it.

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

## Importing statements

The **Import** tab takes a CSV or PDF from a bank or credit card, categorizes every
transaction, and shows the list for review before anything is written.

**CSV is exact.** There is no standard bank CSV, so rather than matching known banks the
parser reads the shape of the file: it finds the rows that look like transactions and works
out which column is which from the data. Verified against the layouts RBC, TD, CIBC, BMO,
and Scotiabank actually emit — headers or none, preamble junk lines, descriptions split
across two columns, single signed amounts or separate debit/credit columns, comma decimals,
and `DD/MM` versus `MM/DD` dates.

**PDF is best-effort.** A PDF stores glyphs at coordinates, not tables, so rows are
reconstructed by grouping text into visual lines and reading each one. The usual
"date, description, amount, balance" layout parses correctly, including telling the amount
apart from the running balance and picking up the year from the statement header. Unusual
layouts may not, and a scanned statement contains no text at all — the app says so rather
than importing nothing silently. What the parser had to assume is stated on screen every
time.

Before anything is imported:

- **Deposits and refunds** are detected and left unselected — money in is not an expense.
- **Duplicates** are matched against the ledger on date, amount, and merchant fingerprint,
  so re-importing an overlapping date range doesn't double up.
- **Tax treatment** is set once for the batch: province, tax-included or not, and whether
  to split out GST/HST at all.
- **Categories** are pre-filled and editable per row.

Imported rows are marked as machine-categorized, so they appear under the **Needs review**
filter until you confirm them. Only categories you change during review are learned from —
accepting a batch of guesses does not harden them into rules.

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
  domain/import/  CSV and PDF statement parsing, auto-categorized candidates
  data/        IndexedDB repositories and the React store
  screens/     Add, Entries, Import, Reports, Settings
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
