import { useEffect, useRef, useState } from 'react'

/**
 * Barcode scanner for packaged food.
 *
 * Chrome exposes a native BarcodeDetector, which is fast and free. Safari does
 * not — and Safari is the target here — so ZXing is lazy-loaded as the fallback.
 * It is ~250 kB, which is why it only downloads when someone actually opens the
 * scanner rather than sitting in the main bundle.
 *
 * The camera needs a secure context: it works on localhost and on a real HTTPS
 * host, but silently refuses over plain http on a LAN address, so the failure
 * is reported rather than left looking broken.
 */

interface Props {
  onDetected: (code: string) => void
  onClose: () => void
}

interface DetectorLike {
  detect: (source: CanvasImageSource) => Promise<{ rawValue: string }[]>
}

export function BarcodeScanner({ onDetected, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('Starting the camera…')

  useEffect(() => {
    let stream: MediaStream | null = null
    let stopped = false
    let controls: { stop: () => void } | null = null
    let raf = 0

    async function start() {
      if (!window.isSecureContext) {
        setError(
          'The camera needs a secure connection. This works on the hosted app or on localhost, but not over plain http on a local network address.',
        )
        return
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('This browser does not give web apps camera access.')
        return
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
        })
      } catch (caught) {
        const name = (caught as Error).name
        setError(
          name === 'NotAllowedError'
            ? 'Camera permission was declined. You can allow it in your browser settings and try again.'
            : `The camera could not be opened (${name}).`,
        )
        return
      }

      if (stopped || !videoRef.current) return
      videoRef.current.srcObject = stream
      await videoRef.current.play().catch(() => undefined)
      setStatus('Point the camera at the barcode')

      const Native = (window as unknown as { BarcodeDetector?: new (options?: unknown) => DetectorLike })
        .BarcodeDetector

      if (Native) {
        const detector = new Native({
          formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'],
        })
        const tick = async () => {
          if (stopped || !videoRef.current) return
          try {
            const found = await detector.detect(videoRef.current)
            if (found.length && found[0].rawValue) {
              onDetected(found[0].rawValue)
              return
            }
          } catch {
            // A frame that cannot be decoded is normal; keep looking.
          }
          raf = requestAnimationFrame(() => void tick())
        }
        void tick()
        return
      }

      // Safari and older browsers: decode in JavaScript instead.
      const { BrowserMultiFormatReader } = await import('@zxing/browser')
      if (stopped) return
      const reader = new BrowserMultiFormatReader()
      controls = await reader.decodeFromVideoElement(videoRef.current, (result) => {
        if (result && !stopped) onDetected(result.getText())
      })
    }

    void start()

    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      controls?.stop()
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [onDetected])

  return (
    <div className="scanner-backdrop" role="dialog" aria-label="Scan a barcode">
      <div className="scanner-frame">
        <video ref={videoRef} playsInline muted className="scanner-video" />
        <div className="scanner-reticle" />
      </div>
      <div className="scanner-bar">
        {error ? (
          <p className="tiny" style={{ color: '#ffd9d6', margin: '0 0 10px' }}>
            {error}
          </p>
        ) : (
          <p className="tiny" style={{ color: '#dbeee2', margin: '0 0 10px' }}>
            {status}
          </p>
        )}
        <button type="button" className="btn block" onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  )
}
