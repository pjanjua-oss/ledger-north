/**
 * Generates the PWA icon set without pulling in an image library.
 *
 * Draws a receipt on a brand-green rounded square directly into an RGBA buffer,
 * then hand-rolls the PNG container (IHDR/IDAT/IEND) around zlib-deflated
 * scanlines. Run with `npm run icons`; output lands in public/icons.
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons')

const GREEN = [33, 125, 72]
const LIGHT_GREEN = [79, 184, 119]
const PAPER = [255, 255, 255]
const INK = [25, 79, 51]

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([length, body, crc])
}

function encodePng(size, pixels) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // truecolour with alpha
  // Each scanline is prefixed with filter type 0 (None).
  const raw = Buffer.alloc(size * (size * 4 + 1))
  for (let y = 0; y < size; y += 1) {
    raw[y * (size * 4 + 1)] = 0
    pixels.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function drawIcon(size) {
  const pixels = Buffer.alloc(size * size * 4)
  const u = size / 100 // one "design unit" = 1% of the icon
  const put = (x, y, [r, g, b]) => {
    const index = (y * size + x) * 4
    pixels[index] = r
    pixels[index + 1] = g
    pixels[index + 2] = b
    pixels[index + 3] = 255
  }

  // Receipt body: a paper rectangle with a torn (zigzag) bottom edge.
  const paperLeft = 26 * u
  const paperRight = 74 * u
  const paperTop = 16 * u
  const paperBottom = 78 * u
  const toothWidth = 8 * u
  const toothHeight = 5 * u

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      // Rounded-square background.
      const radius = 22 * u
      const dx = Math.max(radius - x, x - (size - radius), 0)
      const dy = Math.max(radius - y, y - (size - radius), 0)
      if (dx * dx + dy * dy > radius * radius) continue
      put(x, y, GREEN)

      if (x < paperLeft || x > paperRight || y < paperTop) continue

      if (y > paperBottom) {
        // Zigzag: keep the paper only above the sawtooth profile.
        const phase = ((x - paperLeft) % toothWidth) / toothWidth
        const tooth = Math.abs(phase - 0.5) * 2 * toothHeight
        if (y > paperBottom + tooth) continue
      }

      put(x, y, PAPER)

      // Text lines on the receipt.
      const lineIndex = Math.round((y - 28 * u) / (11 * u))
      const lineY = 28 * u + lineIndex * 11 * u
      if (lineIndex >= 0 && lineIndex <= 3 && Math.abs(y - lineY) < 2.6 * u) {
        const lineRight = lineIndex === 3 ? 58 * u : 66 * u
        if (x > 33 * u && x < lineRight) put(x, y, lineIndex === 3 ? LIGHT_GREEN : INK)
      }
    }
  }

  // Accent bar across the top of the receipt.
  for (let y = Math.round(16 * u); y < Math.round(23 * u); y += 1) {
    for (let x = Math.round(paperLeft); x <= Math.round(paperRight); x += 1) {
      put(x, y, LIGHT_GREEN)
    }
  }

  return pixels
}

/**
 * Windows .ico, for the desktop shortcuts. Vista and later accept PNG payloads
 * inside the container, so the same encoder covers both formats.
 */
function encodeIco(sizes) {
  const images = sizes.map((size) => encodePng(size, drawIcon(size)))
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0) // reserved
  header.writeUInt16LE(1, 2) // 1 = icon
  header.writeUInt16LE(sizes.length, 4)

  let offset = 6 + sizes.length * 16
  const entries = sizes.map((size, index) => {
    const entry = Buffer.alloc(16)
    // A stored dimension of 0 means 256 - the format only has one byte for it.
    entry[0] = size >= 256 ? 0 : size
    entry[1] = size >= 256 ? 0 : size
    entry[2] = 0 // palette size, 0 for truecolour
    entry[3] = 0 // reserved
    entry.writeUInt16LE(1, 4) // colour planes
    entry.writeUInt16LE(32, 6) // bits per pixel
    entry.writeUInt32LE(images[index].length, 8)
    entry.writeUInt32LE(offset, 12)
    offset += images[index].length
    return entry
  })

  return Buffer.concat([header, ...entries, ...images])
}

mkdirSync(OUT_DIR, { recursive: true })
for (const [name, size] of [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
]) {
  writeFileSync(resolve(OUT_DIR, name), encodePng(size, drawIcon(size)))
  console.log(`wrote ${name} (${size}x${size})`)
}

writeFileSync(resolve(OUT_DIR, 'app.ico'), encodeIco([256, 48, 32, 16]))
console.log('wrote app.ico (256, 48, 32, 16)')
