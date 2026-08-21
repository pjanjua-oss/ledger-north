# Waits for the dev server, then opens the app in its own window.
#
# Vite's --open hands the URL to the default browser, which lands it in a tab
# alongside everything else and shows an address bar. Edge and Chrome both
# support --app=, which gives a clean standalone window with no browser
# furniture - much closer to what a desktop app should feel like.
#
# Called by the launcher; not meant to be run on its own.

param(
    [string]$Url = 'http://localhost:5180',
    [int]$TimeoutSeconds = 90,
    # Check once and give up immediately, rather than waiting for a server that
    # is about to be started. The launcher uses this to answer "is it already
    # running?" before deciding whether to start a second one.
    [switch]$OnlyIfRunning,
    # Report whether the server is up without opening anything. The phone
    # launcher uses this purely as a "is it already serving?" probe.
    [switch]$NoBrowser
)

# A self-signed certificate is expected on the HTTPS port, so don't let the
# probe fail on trust alone.
add-type @"
using System.Net; using System.Security.Cryptography.X509Certificates;
public class TrustAll : ICertificatePolicy {
  public bool CheckValidationResult(ServicePoint sp, X509Certificate c, WebRequest r, int p) { return true; }
}
"@ -ErrorAction SilentlyContinue
try {
    [System.Net.ServicePointManager]::CertificatePolicy = New-Object TrustAll
    [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.SecurityProtocolType]::Tls12
} catch {}

$ErrorActionPreference = 'SilentlyContinue'

# Poll rather than sleeping a fixed amount: a cold start after `npm install`
# takes far longer than a warm one.
$deadline = if ($OnlyIfRunning) { Get-Date } else { (Get-Date).AddSeconds($TimeoutSeconds) }
$ready = $false
do {
    try {
        $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 2
        if ($response.StatusCode -eq 200) { $ready = $true; break }
    } catch {
        if ($OnlyIfRunning) { break }
        Start-Sleep -Milliseconds 400
    }
} while ((Get-Date) -lt $deadline)

if (-not $ready) {
    # Either the server never came up, or we were only asked to check. Opening a
    # browser at a dead port would only be confusing, so report and stop.
    exit 1
}

if ($NoBrowser) { exit 0 }

$browsers = @(
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe"
)

foreach ($browser in $browsers) {
    if (Test-Path $browser) {
        # A separate user-data-dir keeps the app window out of the everyday
        # browser session, so closing your tabs doesn't close the app.
        $profileDir = Join-Path $env:LOCALAPPDATA 'PersonnelExpenseTracker\browser'
        Start-Process -FilePath $browser -ArgumentList @(
            "--app=$Url",
            "--user-data-dir=`"$profileDir`"",
            '--no-first-run',
            '--no-default-browser-check'
        )
        exit 0
    }
}

# No Chromium browser found - fall back to whatever handles http.
Start-Process $Url
