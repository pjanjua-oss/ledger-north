/**
 * Rasterises src/assets/logo.svg into the PNG and ICO files the app ships.
 *
 * The previous generator drew the icon pixel by pixel with no anti-aliasing,
 * which left the torn edge and the rounded corners visibly jagged. Rather than
 * add an image library, this drives the copy of Chrome already installed:
 * headless Chrome screenshots the SVG on a transparent background at each size,
 * which gives properly anti-aliased output from a single SVG source of truth.
 *
 *   npm run icons
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SVG = join(ROOT, 'src', 'assets', 'logo.svg')
const OUT_DIR = join(ROOT, 'public', 'icons')

const CHROME_CANDIDATES = [
  join(process.env['ProgramFiles'] ?? '', 'Google/Chrome/Application/chrome.exe'),
  join(process.env['ProgramFiles(x86)'] ?? '', 'Google/Chrome/Application/chrome.exe'),
  join(process.env['ProgramFiles(x86)'] ?? '', 'Microsoft/Edge/Application/msedge.exe'),
  join(process.env['ProgramFiles'] ?? '', 'Microsoft/Edge/Application/msedge.exe'),
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
]

function findBrowser() {
  const found = CHROME_CANDIDATES.find((path) => path && existsSync(path))
  if (!found) {
    throw new Error(
      'No Chrome or Edge found to rasterise the logo. Install one, or export the PNGs by hand from src/assets/logo.svg.',
    )
  }
  return found
}

function renderPng(browser, svg, size) {
  const work = join(tmpdir(), `petr-icon-${size}`)
  mkdirSync(work, { recursive: true })

  // The page is sized exactly to the icon with no margin, so the screenshot is
  // the artwork and nothing else.
  const page = join(work, 'icon.html')
  writeFileSync(
    page,
    `<!doctype html><meta charset="utf-8"><style>
       html,body{margin:0;padding:0;background:transparent}
       svg{display:block;width:${size}px;height:${size}px}
     </style>${svg}`,
  )

  execFileSync(
    browser,
    [
      '--headless',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--default-background-color=00000000',
      `--screenshot=${join(work, 'out.png')}`,
      `--window-size=${size},${size}`,
      page,
    ],
    { stdio: 'pipe' },
  )

  const png = readFileSync(join(work, 'out.png'))
  rmSync(work, { recursive: true, force: true })
  return png
}

/* ---- ICO container. Vista and later accept PNG payloads directly. ---- */
function encodeIco(images) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)

  let offset = 6 + images.length * 16
  const entries = images.map(({ size, png }) => {
    const entry = Buffer.alloc(16)
    // A stored dimension of 0 means 256; the field is only one byte wide.
    entry[0] = size >= 256 ? 0 : size
    entry[1] = size >= 256 ? 0 : size
    entry.writeUInt16LE(1, 4)
    entry.writeUInt16LE(32, 6)
    entry.writeUInt32LE(png.length, 8)
    entry.writeUInt32LE(offset, 12)
    offset += png.length
    return entry
  })

  return Buffer.concat([header, ...entries, ...images.map((item) => item.png)])
}

const browser = findBrowser()
const svg = readFileSync(SVG, 'utf8')
mkdirSync(OUT_DIR, { recursive: true })
console.log(`Rasterising with ${browser}`)

for (const [name, size] of [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
  // Letterhead for the PDF report. It prints at 34pt, so 96px is about 200dpi -
  // sharp in print without jsPDF embedding a needlessly large bitmap.
  ['logo-96.png', 96],
]) {
  writeFileSync(join(OUT_DIR, name), renderPng(browser, svg, size))
  console.log(`  ${name} (${size}x${size})`)
}

const icoSizes = [256, 48, 32, 16]
writeFileSync(
  join(OUT_DIR, 'app.ico'),
  encodeIco(icoSizes.map((size) => ({ size, png: renderPng(browser, svg, size) }))),
)
console.log(`  app.ico (${icoSizes.join(', ')})`)

// A copy in public/ so the SVG can be linked as a favicon directly, which any
// modern browser prefers over the rasterised versions.
writeFileSync(join(OUT_DIR, 'logo.svg'), svg)
console.log('  logo.svg')
