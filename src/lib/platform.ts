/**
 * iOS-specific capability checks.
 *
 * Safari on iPhone differs from Chrome on Android in ways that matter to this
 * app: it never fires `beforeinstallprompt`, it ignores `<a download>`, and it
 * evicts IndexedDB after seven days of not visiting the site unless storage is
 * marked persistent. Each of those needs a different code path, so detect once
 * here rather than sprinkling sniffing through the screens.
 */

export function isIOS(): boolean {
  // iPadOS 13+ reports itself as a Mac; the touch-point count gives it away.
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

/** True in Safari proper, false in Chrome/Firefox/Edge on iOS (all WebKit shells). */
export function isIOSSafari(): boolean {
  return isIOS() && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent)
}

/** Running from the Home Screen rather than inside a browser tab. */
export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // Safari's own non-standard flag, still the only reliable one on iOS.
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export interface StorageStatus {
  persisted: boolean
  /** False when the browser has no Storage API at all. */
  supported: boolean
  usage: number
  quota: number
}

/**
 * Ask the browser to exempt this origin from routine eviction, then report
 * where things stand. Safari grants persistence for sites added to the Home
 * Screen and for ones the user has interacted with enough; calling it is
 * harmless and never prompts.
 */
export async function ensurePersistentStorage(): Promise<StorageStatus> {
  if (!navigator.storage?.estimate) {
    return { persisted: false, supported: false, usage: 0, quota: 0 }
  }

  let persisted = false
  try {
    persisted = (await navigator.storage.persisted?.()) ?? false
    if (!persisted && navigator.storage.persist) {
      persisted = await navigator.storage.persist()
    }
  } catch {
    // Safari throws rather than returning false in some private-mode states.
    persisted = false
  }

  const { usage = 0, quota = 0 } = await navigator.storage.estimate()
  return { persisted, supported: true, usage, quota }
}
