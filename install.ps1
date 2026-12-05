[CmdletBinding()]
param(
    [string]$ProfilePath = "",
    [string]$InstallDir = ""
)

$ErrorActionPreference = "Stop"
$pluginName = "@local/dsh-music-widget"
$source = Join-Path $PSScriptRoot "plugin"

function Fail([string]$message) {
    Write-Host ""
    Write-Host "ERROR: $message" -ForegroundColor Red
    exit 1
}

if (-not (Test-Path -LiteralPath $source)) {
    Fail "The 'plugin' folder is missing. Extract the whole zip before running install.ps1."
}

# Locate a DSH profile.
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
if ($InstallDir.Length -lt 8) {
    Fail "InstallDir is too short: $InstallDir"
}

Write-Host "DSH profile : $ProfilePath"
Write-Host "Plugin files: $InstallDir"
Write-Host ""

# Replace the installed copy with this release.
if (Test-Path -LiteralPath $InstallDir) {
    Remove-Item -LiteralPath $InstallDir -Recurse -Force
}
New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
Copy-Item -Path (Join-Path $source "*") -Destination $InstallDir -Recurse -Force

# Link the package into the profile's node_modules.
$scopeDir = Join-Path $ProfilePath "node_modules\@local"
New-Item -ItemType Directory -Path $scopeDir -Force | Out-Null
$link = Join-Path $scopeDir "dsh-music-widget"

if (Test-Path -LiteralPath $link) {
    $item = Get-Item -LiteralPath $link -Force
    $isLink = (($item.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0)
    if (-not $isLink) {
        Fail "$link already exists and is not a junction. Move it away, then run again."
    }
    [System.IO.Directory]::Delete($link, $false)
    if (Test-Path -LiteralPath $link) {
        Fail "Could not remove the old junction: $link"
    }
}
New-Item -ItemType Junction -Path $link -Target $InstallDir | Out-Null

# Register the dependency and bundle in the profile manifest.
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = "$profilePackage.bak-music-widget-$stamp"
Copy-Item -LiteralPath $profilePackage -Destination $backup -Force
$raw = [System.IO.File]::ReadAllText($profilePackage)
$pkg = $raw | ConvertFrom-Json

if ($null -eq $pkg.dependencies) {
    $pkg | Add-Member -NotePropertyName dependencies -NotePropertyValue ([pscustomobject]@{})
}
$linkSpec = "link:" + ($InstallDir -replace "\\", "/")
$pkg.dependencies | Add-Member -NotePropertyName $pluginName -NotePropertyValue $linkSpec -Force

if ($null -eq $pkg.dsh -or $null -eq $pkg.dsh.profile) {
    Fail "This profile package.json has no dsh.profile section. Is this a DSH profile?"
}

$bundles = @()
if ($pkg.dsh.profile.bundles) {
    $bundles = @($pkg.dsh.profile.bundles)
}
if ($bundles -notcontains $pluginName) {
    $bundles += $pluginName
}
$pkg.dsh.profile | Add-Member -NotePropertyName bundles -NotePropertyValue $bundles -Force

$json = $pkg | ConvertTo-Json -Depth 100
[System.IO.File]::WriteAllText($profilePackage, $json, (New-Object System.Text.UTF8Encoding($false)))

Write-Host ""
Write-Host "Installed $pluginName" -ForegroundColor Green
Write-Host "Profile backup: $backup"
Write-Host ""
Write-Host "Next: fully quit and restart DSH. The widget will appear at the bottom of the sidebar."
Write-Host "If it does not appear after restart, press Ctrl+R once."
Write-Host ""
Write-Host "Optional: install 'dsh-music-panel' for DSH-player mode and the lyrics page."
