[CmdletBinding()]
param()

$ErrorActionPreference = "Stop"
$packageRoot = $PSScriptRoot
$root = Split-Path -Parent $packageRoot
$pluginSource = Join-Path $root "plugin"
$dist = Join-Path $root "dist"
$stage = Join-Path $dist "_stage"
$zipRoot = Join-Path $stage "dsh-music-widget"

$pluginPackage = Join-Path $pluginSource "package.json"
if (-not (Test-Path -LiteralPath $pluginPackage)) {
    throw "Plugin package.json not found: $pluginPackage"
}
$version = (Get-Content -LiteralPath $pluginPackage -Raw | ConvertFrom-Json).version
if (-not $version) {
    throw "Could not read plugin version."
}

$node = "C:\Users\Administrator\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
if (Test-Path -LiteralPath $node) {
    & $node --check (Join-Path $pluginSource "client.js")
    if ($LASTEXITCODE -ne 0) { throw "client.js syntax check failed." }
    & $node --check (Join-Path $pluginSource "index.js")
    if ($LASTEXITCODE -ne 0) { throw "index.js syntax check failed." }
    & $node --check (Join-Path $pluginSource "float.js")
    if ($LASTEXITCODE -ne 0) { throw "float.js syntax check failed." }
}

if (Test-Path -LiteralPath $stage) {
    Remove-Item -LiteralPath $stage -Recurse -Force
}
New-Item -ItemType Directory -Path $zipRoot -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $zipRoot "plugin") -Force | Out-Null

Copy-Item -Path (Join-Path $pluginSource "*") -Destination (Join-Path $zipRoot "plugin") -Recurse -Force
Get-ChildItem -LiteralPath $packageRoot -Filter "*.md" | Copy-Item -Destination $zipRoot -Force
Copy-Item -LiteralPath (Join-Path $root "README.md") -Destination $zipRoot -Force
Copy-Item -LiteralPath (Join-Path $root "USAGE.md") -Destination $zipRoot -Force
Copy-Item -LiteralPath (Join-Path $packageRoot "install.ps1") -Destination $zipRoot -Force
Copy-Item -LiteralPath (Join-Path $packageRoot "install.cmd") -Destination $zipRoot -Force
Copy-Item -LiteralPath (Join-Path $packageRoot "uninstall.ps1") -Destination $zipRoot -Force
Copy-Item -LiteralPath (Join-Path $packageRoot "preview.png") -Destination $zipRoot -Force
Copy-Item -LiteralPath (Join-Path $packageRoot "preview-float.png") -Destination $zipRoot -Force

$zip = Join-Path $dist ("dsh-music-widget-{0}.zip" -f $version)
if (Test-Path -LiteralPath $zip) {
    Remove-Item -LiteralPath $zip -Force
}
Compress-Archive -Path $zipRoot -DestinationPath $zip -CompressionLevel Optimal
Remove-Item -LiteralPath $stage -Recurse -Force

Write-Host ("Built {0} ({1:N0} bytes)" -f $zip, (Get-Item -LiteralPath $zip).Length) -ForegroundColor Green
