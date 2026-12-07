Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class DshFloatWin {
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
}
"@
$hwnd = [IntPtr]::Zero
for ($i = 0; $i -lt 40; $i++) {
  $p = Get-Process msedge -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -eq 'DSH Music' } | Select-Object -First 1
  if ($p) { $hwnd = $p.MainWindowHandle; break }
  Start-Sleep -Milliseconds 250
}
if ($hwnd -ne [IntPtr]::Zero) {
  $ok = [DshFloatWin]::SetWindowPos($hwnd, [IntPtr](-1), 0, 0, 0, 0, 0x0013)
  Write-Output "hwnd=$hwnd ok=$ok"
} else {
  Write-Output 'window not found'
}
