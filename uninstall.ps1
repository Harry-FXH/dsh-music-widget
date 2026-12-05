[CmdletBinding()]
param(
    [string]$ProfilePath = "",
    [string]$InstallDir = "",
    [switch]$KeepFiles
)

$ErrorActionPreference = "Stop"
$pluginName = "@local/dsh-music-widget"

function Fail([string]$message) {
    Write-Host ""
    Write-Host "ERROR: $message" -ForegroundColor Red
    exit 1
}

if (-not $ProfilePath) {
    $profilesRoot = Join-Path $env:USERPROFILE ".dsh\profiles"
    if (-not (Test-Path -LiteralPath $profilesRoot)) {
        Fail "DSH profiles folder not found: $profilesRoot. Pass -ProfilePath <folder>."
    }
    $candidates = @(Get-ChildItem -LiteralPath $profilesRoot -Directory |
        Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName "package.json") })
    $desktop = $candidates | Where-Object { $_.Name -eq "desktop" } | Select-Object -First 1
    if ($desktop) {
        $ProfilePath = $desktop.FullName
    } elseif ($candidates.Count -eq 1) {
        $ProfilePath = $candidates[0].FullName
    } else {
        $names = ($candidates | ForEach-Object { $_.Name }) -join ", "
        Fail "Multiple DSH profiles found ($names). Pass -ProfilePath with the one to use."
    }
}

if (Test-Path -LiteralPath $ProfilePath -PathType Leaf) {
    $ProfilePath = Split-Path -Parent $ProfilePath
}
$ProfilePath = (Resolve-Path -LiteralPath $ProfilePath).Path
$profilePackage = Join-Path $ProfilePath "package.json"
if (-not (Test-Path -LiteralPath $profilePackage)) {
    Fail "package.json not found in profile: $ProfilePath"
}

if (-not $InstallDir) {
    $InstallDir = Join-Path $env:LOCALAPPDATA "dsh-music-widget-plugin"
}
$InstallDir = [System.IO.Path]::GetFullPath($InstallDir)

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = "$profilePackage.bak-music-widget-$stamp"
Copy-Item -LiteralPath $profilePackage -Destination $backup -Force
$raw = [System.IO.File]::ReadAllText($profilePackage)
$pkg = $raw | ConvertFrom-Json

if ($pkg.dependencies -and $pkg.dependencies.PSObject.Properties.Name -contains $pluginName) {
    $pkg.dependencies.PSObject.Properties.Remove($pluginName)
}
if ($pkg.dsh -and $pkg.dsh.profile -and $pkg.dsh.profile.bundles) {
    $remaining = @($pkg.dsh.profile.bundles | Where-Object { $_ -ne $pluginName })
    $pkg.dsh.profile | Add-Member -NotePropertyName bundles -NotePropertyValue $remaining -Force
}

$json = $pkg | ConvertTo-Json -Depth 100
[System.IO.File]::WriteAllText($profilePackage, $json, (New-Object System.Text.UTF8Encoding($false)))

$link = Join-Path $ProfilePath "node_modules\@local\dsh-music-widget"
if (Test-Path -LiteralPath $link) {
    $item = Get-Item -LiteralPath $link -Force
    if (($item.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) {
        [System.IO.Directory]::Delete($link, $false)
    }
}

if (-not $KeepFiles -and (Test-Path -LiteralPath $InstallDir)) {
    Remove-Item -LiteralPath $InstallDir -Recurse -Force
}

Write-Host ""
Write-Host "Removed $pluginName" -ForegroundColor Green
Write-Host "Profile backup: $backup"
Write-Host "Restart DSH to finish."
if (-not $KeepFiles) {
    Write-Host "Your playback data in %LOCALAPPDATA%\dsh-music-widget was not touched."
}
