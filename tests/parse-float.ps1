$p = Join-Path $PSScriptRoot '..\plugin\float-window.ps1'
$tokens = $null
$errors = $null
[void][System.Management.Automation.Language.Parser]::ParseFile($p, [ref]$tokens, [ref]$errors)
if ($errors.Count) {
  $errors | ForEach-Object { $_.Message }
  exit 1
}
'parse ok'
