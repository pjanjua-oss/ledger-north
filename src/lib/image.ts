/**
 * Receipt photos come off a phone camera at several megabytes each, and they
 * live in IndexedDB forever. Downscale and re-encode before storing: 1600px on
 * the long edge stays readable for a CRA audit while cutting the file ~10x.
 *
 * On an iPhone this also does real format work. The camera hands over HEIC,
 * which nothing outside Apple's ecosystem opens, so re-encoding to JPEG is what
 * makes an exported receipt readable by a bookkeeper on Windows.
 */
const MAX_EDGE = 1600
const QUALITY = 0.82

interface Decoded {
  source: CanvasImageSource
  width: number
  height: number
  release: () => void
}

/**
 * Decode with whatever the browser offers.
 *
 * `imageOrientation: 'from-image'` matters on iOS: a receipt shot in landscape
 * carries an EXIF rotation flag, and without this the stored copy comes out
 * sideways. Safari only accepted the option from 16.4, hence the retry, and the
 * <img> path covers both older WebKit and any format createImageBitmap refuses.
 */
async function decode(file: File): Promise<Decoded | null> {
  if (typeof createImageBitmap === 'function') {
    for (const options of [{ imageOrientation: 'from-image' } as const, undefined]) {
      try {
        const bitmap = await createImageBitmap(file, options)
        return {
          source: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          release: () => bitmap.close(),
        }
      } catch {
        // Try the next strategy.
      }
    }
  }

  // <img> decoding: Safari applies EXIF orientation here on its own, and it is
  // the only path that reads HEIC.
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    }
  } catch {
    URL.revokeObjectURL(url)
    return null
  }
}

export async function compressImage(file: File): Promise<Blob> {
  // HEIC arrives with an empty or non-image type from some iOS versions, so go
  // by extension too rather than skipping the conversion that matters most.
  const looksLikeImage = file.type.startsWith('image/') || /\.(hei[cf]|jpe?g|png|webp)$/i.test(file.name)
  if (!looksLikeImage) return file

  const decoded = await decode(file)
  if (!decoded) return file

  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(decoded.width, decoded.height))
    const width = Math.round(decoded.width * scale)
    const height = Math.round(decoded.height * scale)
    if (!width || !height) return file

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(decoded.source, 0, 0, width, height)

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', QUALITY),
    )
    if (!blob) return file

    // Keep the re-encode when it shrank the file, and also when the original
    // was HEIC - a slightly larger JPEG still beats a receipt nobody can open.
    const wasHeic = /hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name)
    return blob.size < file.size || wasHeic ? blob : file
  } finally {
    decoded.release()
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
