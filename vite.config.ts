import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { VitePWA } from 'vite-plugin-pwa'

/**
 * `npm run dev:https` sets HTTPS=1. iOS refuses to register a service worker
 * over plain HTTP on a LAN address, so testing the installed behaviour on an
 * iPhone needs TLS even in development. The certificate is self-signed - Safari
 * will ask you to trust it once per session.
 */
const useHttps = process.env.HTTPS === '1'

/**
 * Where the app will be served from.
 *
 * Locally that is the root. On GitHub Pages it is /<repo>/, and every absolute
 * asset path would 404 without this - so the deploy sets BASE_PATH and Vite
 * rewrites the URLs, while the manifest and service worker are kept relative so
 * they resolve against wherever the app actually lands.
 */
const base = process.env.BASE_PATH || '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    ...(useHttps ? [basicSsl()] : []),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/apple-touch-icon.png'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
        // Receipts can make the precache large; keep the cap generous.
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
      // Without this the service worker is inert in `npm run dev`, so the
      // install and offline behaviour can only be tested against a build.
      devOptions: { enabled: useHttps, type: 'module' },
      manifest: {
        name: 'Personnel Expense Tracker and Recorder',
        short_name: 'Expenses',
        description:
          'Log expenses, capture receipts, track mileage and per diems, and export reports - all stored on this device.',
        theme_color: '#2f9d5c',
        background_color: '#e7f1e9',
        display: 'standalone',
        orientation: 'portrait',
        // Relative, so the same build works at the site root and under a
        // /<repo>/ path on GitHub Pages.
        start_url: '.',
        scope: '.',
        categories: ['finance', 'productivity', 'business'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  server: {
    host: true,
    port: 5180,
    // Fail loudly instead of silently sliding to 5181, so the address the
    // launcher scripts open is always the address the server is on.
    strictPort: true,
  },
})
