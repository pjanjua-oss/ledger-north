# Puts shortcuts to the two launchers on the Desktop.
#
# The project lives under .claude\worktrees\, which is a dot-prefixed junction
# four levels deep - findable, but not by anyone who does not already know it is
# there. Run this once and the launchers are on the Desktop with the app's icon.
#
#   npm run shortcuts
#
# Delete the two .lnk files to undo; nothing else is touched.

$ErrorActionPreference = 'Stop'

$projectDir = Split-Path -Parent $PSScriptRoot
$desktop = [Environment]::GetFolderPath('Desktop')
$icon = Join-Path $projectDir 'public\icons\app.ico'

$shortcuts = @(
    @{
        Name        = 'Expense Tracker.lnk'
        Target      = Join-Path $projectDir 'Start Expense Tracker.bat'
        Note        = 'Run the Personnel Expense Tracker on this PC'
        WindowStyle = 7
    },
    @{
        # The iPhone launcher prints the address you need to type into Safari,
        # so this one has to stay visible.
        Name        = 'Expense Tracker (iPhone).lnk'
        Target      = Join-Path $projectDir 'Start for iPhone.bat'
        Note        = 'Serve the Expense Tracker over HTTPS so an iPhone can install it'
        WindowStyle = 1
    }
)

$shell = New-Object -ComObject WScript.Shell

foreach ($item in $shortcuts) {
    if (-not (Test-Path $item.Target)) {
        throw "Launcher not found: $($item.Target)"
    }

    $path = Join-Path $desktop $item.Name
    $link = $shell.CreateShortcut($path)
    $link.TargetPath = $item.Target
    $link.WorkingDirectory = $projectDir
    $link.Description = $item.Note
    if (Test-Path $icon) { $link.IconLocation = "$icon,0" }
    # 7 = minimised. The console is the app's engine and its stop button, so it
    # has to stay running, but nobody needs to look at it.
    $link.WindowStyle = $item.WindowStyle
    $link.Save()

    Write-Host "  Created  $path"
}

Write-Host ''
Write-Host "  Two shortcuts are on your Desktop. Double-click 'Expense Tracker' to start."
Write-Host ''
