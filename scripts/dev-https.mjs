/**
 * Serve the app over HTTPS on the LAN so an iPhone can install it.
 *
 * iOS only registers a service worker in a secure context, and a bare
 * `http://192.168.x.x` is not one. This starts Vite with a self-signed
 * certificate and prints the address to open in Safari. Safari will warn that
 * the certificate is untrusted the first time - choose "Show Details" then
 * "visit this website" to accept it for the session.
 *
 * Run with `npm run dev:https`, or `npm run preview:https` to serve the built
 * output (closer to what actually ships, and what you want for testing offline
 * behaviour).
 */
import { networkInterfaces } from 'node:os'
import { createServer, preview } from 'vite'

process.env.HTTPS = '1'

const wantPreview = process.argv.includes('--preview')
// Deliberately not 5180. The PC launcher serves plain HTTP there, and if the
// phone server took the same port it would replace it with an HTTPS one - at
// which point the desktop app window, pointed at http://localhost:5180, simply
// stops loading. Both can now run at once.
const port = 5181

function lanAddresses() {
  return Object.values(networkInterfaces())
    .flat()
    .filter((iface) => iface && iface.family === 'IPv4' && !iface.internal)
    .map((iface) => iface.address)
}

const server = wantPreview
  ? await preview({ preview: { host: true, port, strictPort: true } })
  : await createServer({ server: { host: true, port, strictPort: true } })

if (!wantPreview) await server.listen()

console.log(`\n  ${wantPreview ? 'Preview' : 'Dev'} server over HTTPS\n`)
console.log(`  On this machine:  https://localhost:${port}/`)
for (const address of lanAddresses()) {
  console.log(`  On your iPhone:   https://${address}:${port}/`)
}
console.log(
  '\n  Safari will warn about the self-signed certificate. Show Details ->\n' +
    '  "visit this website" to accept it, then Share -> Add to Home Screen.\n',
)
