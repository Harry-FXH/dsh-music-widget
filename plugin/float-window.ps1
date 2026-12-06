param(
  [Parameter(Mandatory = $true)][string]$Url
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Web

$uri = [Uri]$Url
$base = $uri.GetLeftPart([UriPartial]::Authority)
$token = [System.Web.HttpUtility]::ParseQueryString($uri.Query).Get('token')
if (-not $token) { throw 'missing float token' }

Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class DshFloatNative {
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
}
'@

[System.Windows.Forms.Application]::EnableVisualStyles()
$form = New-Object System.Windows.Forms.Form
$form.Text = 'DSH Music'
$form.ClientSize = New-Object System.Drawing.Size(400, 258)
$form.StartPosition = [System.Windows.Forms.FormStartPosition]::Manual
$form.FormBorderStyle = [System.Windows.Forms.FormBorderStyle]::FixedSingle
$form.MaximizeBox = $false
$form.MinimizeBox = $true
$form.BackColor = [System.Drawing.Color]::FromArgb(11, 13, 20)
$form.ForeColor = [System.Drawing.Color]::White
$form.TopMost = $true
$screen = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
$form.Location = New-Object System.Drawing.Point(($screen.Right - 430), ($screen.Top + 24))

$cover = New-Object System.Windows.Forms.PictureBox
$cover.Location = New-Object System.Drawing.Point(14, 14)
$cover.Size = New-Object System.Drawing.Size(84, 84)
$cover.SizeMode = [System.Windows.Forms.PictureBoxSizeMode]::Zoom
$cover.BackColor = [System.Drawing.Color]::FromArgb(24, 28, 40)
$form.Controls.Add($cover)

$title = New-Object System.Windows.Forms.Label
$title.Location = New-Object System.Drawing.Point(112, 18)
$title.Size = New-Object System.Drawing.Size(272, 24)
$title.Font = New-Object System.Drawing.Font('Microsoft YaHei UI', 11, [System.Drawing.FontStyle]::Bold)
$title.AutoEllipsis = $true
$form.Controls.Add($title)

$artist = New-Object System.Windows.Forms.Label
$artist.Location = New-Object System.Drawing.Point(112, 46)
$artist.Size = New-Object System.Drawing.Size(272, 22)
$artist.Font = New-Object System.Drawing.Font('Microsoft YaHei UI', 8.5)
$artist.ForeColor = [System.Drawing.Color]::FromArgb(190, 196, 212)
$artist.AutoEllipsis = $true
$form.Controls.Add($artist)

function New-FloatButton($text, $x, $w) {
  $b = New-Object System.Windows.Forms.Button
  $b.Text = $text
  $b.Location = New-Object System.Drawing.Point($x, 82)
  $b.Size = New-Object System.Drawing.Size($w, 30)
  $b.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
  $b.FlatAppearance.BorderSize = 0
  $b.BackColor = [System.Drawing.Color]::FromArgb(11, 13, 20)
  $b.ForeColor = [System.Drawing.Color]::White
  $b.Font = New-Object System.Drawing.Font('Segoe UI Symbol', 12)
  $b.TabStop = $false
  $form.Controls.Add($b)
  return $b
}

$prev = New-FloatButton '⏮' 112 30
$play = New-FloatButton '▶' 148 34
$next = New-FloatButton '⏭' 188 30

$badge = New-Object System.Windows.Forms.Label
$badge.Location = New-Object System.Drawing.Point(330, 88)
$badge.Size = New-Object System.Drawing.Size(56, 22)
$badge.TextAlign = [System.Drawing.ContentAlignment]::MiddleCenter
$badge.Font = New-Object System.Drawing.Font('Microsoft YaHei UI', 7.5, [System.Drawing.FontStyle]::Bold)
$badge.BackColor = [System.Drawing.Color]::FromArgb(32, 36, 48)
$badge.ForeColor = [System.Drawing.Color]::FromArgb(200, 206, 224)
$form.Controls.Add($badge)

$spinner = New-Object System.Windows.Forms.Label
$spinner.Location = New-Object System.Drawing.Point(304, 87)
$spinner.Size = New-Object System.Drawing.Size(22, 22)
$spinner.TextAlign = [System.Drawing.ContentAlignment]::MiddleCenter
$spinner.Font = New-Object System.Drawing.Font('Segoe UI Symbol', 11, [System.Drawing.FontStyle]::Bold)
$spinner.ForeColor = [System.Drawing.Color]::FromArgb(86, 160, 255)
$spinner.BackColor = [System.Drawing.Color]::Transparent
$spinner.Text = '◜'
$spinner.Visible = $false
$form.Controls.Add($spinner)
$spinner.BringToFront()

$speaker = New-Object System.Windows.Forms.Label
$speaker.Location = New-Object System.Drawing.Point(14, 137)
$speaker.Size = New-Object System.Drawing.Size(26, 20)
$speaker.Text = '🔊'
$speaker.Font = New-Object System.Drawing.Font('Segoe UI Symbol', 9)
$form.Controls.Add($speaker)

$vol = New-Object System.Windows.Forms.TrackBar
$vol.Location = New-Object System.Drawing.Point(42, 130)
$vol.Size = New-Object System.Drawing.Size(300, 32)
$vol.Minimum = 0
$vol.Maximum = 100
$vol.TickStyle = [System.Windows.Forms.TickStyle]::None
$vol.AutoSize = $false
$form.Controls.Add($vol)

$volValue = New-Object System.Windows.Forms.Label
$volValue.Location = New-Object System.Drawing.Point(346, 137)
$volValue.Size = New-Object System.Drawing.Size(40, 20)
$volValue.TextAlign = [System.Drawing.ContentAlignment]::MiddleRight
$volValue.Font = New-Object System.Drawing.Font('Microsoft YaHei UI', 8.5, [System.Drawing.FontStyle]::Bold)
$form.Controls.Add($volValue)

$cur = New-Object System.Windows.Forms.Label
$cur.Location = New-Object System.Drawing.Point(14, 177)
$cur.Size = New-Object System.Drawing.Size(48, 18)
$cur.Font = New-Object System.Drawing.Font('Microsoft YaHei UI', 8)
$form.Controls.Add($cur)

$dur = New-Object System.Windows.Forms.Label
$dur.Location = New-Object System.Drawing.Point(338, 177)
$dur.Size = New-Object System.Drawing.Size(48, 18)
$dur.TextAlign = [System.Drawing.ContentAlignment]::MiddleRight
$dur.Font = New-Object System.Drawing.Font('Microsoft YaHei UI', 8)
$form.Controls.Add($dur)

$seek = New-Object System.Windows.Forms.TrackBar
$seek.Location = New-Object System.Drawing.Point(14, 196)
$seek.Size = New-Object System.Drawing.Size(372, 30)
$seek.Minimum = 0
$seek.Maximum = 1000
$seek.TickStyle = [System.Windows.Forms.TickStyle]::None
$seek.AutoSize = $false
$form.Controls.Add($seek)

$state = $null
$lastCover = ''
$script:volDragging = $false
$script:seekDragging = $false

function Format-Time([double]$sec) {
  if ($sec -lt 0 -or [double]::IsNaN($sec)) { return '0:00' }
  $s = [int][Math]::Floor($sec)
  return ('{0}:{1:00}' -f [int]($s / 60), ($s % 60))
}

$script:pendingCommands = New-Object System.Collections.ArrayList
$script:spinFrame = 0

$spinTimer = New-Object System.Windows.Forms.Timer
$spinTimer.Interval = 90
$spinTimer.Add_Tick({
  $script:spinFrame = ($script:spinFrame + 1) % 4
  $spinner.Text = @('◜', '◝', '◞', '◟')[$script:spinFrame]
  foreach ($entry in @($script:pendingCommands)) {
    if ($entry.Task.IsCompleted) {
      try { [void]$entry.Task.GetAwaiter().GetResult() } catch { }
      $entry.Client.Dispose()
      [void]$script:pendingCommands.Remove($entry)
    }
  }
  if ($script:pendingCommands.Count -eq 0) {
    $spinner.Visible = $false
    $spinTimer.Stop()
    Refresh-Float
  }
})

function Invoke-FloatCommand([string]$action, $value = $null) {
  try {
    $body = @{ action = $action }
    if ($null -ne $value) { $body.value = $value }
    $json = $body | ConvertTo-Json -Compress
    $client = New-Object System.Net.WebClient
    $client.Headers['Content-Type'] = 'application/json'
    $task = $client.UploadStringTaskAsync("$base/music-widget/float/command?token=$token", 'POST', $json)
    [void]$script:pendingCommands.Add([pscustomobject]@{ Task = $task; Client = $client })
    $spinner.Visible = $true
    $spinner.BringToFront()
    if (-not $spinTimer.Enabled) { $spinTimer.Start() }
  } catch { }
}

function Refresh-Float {
  if ($script:pendingCommands.Count -gt 0) { return }
  try {
    $res = Invoke-RestMethod -Uri "$base/music-widget/float/state?token=$token" -TimeoutSec 1
    $script:state = $res.state
    if (-not $state -or -not $state.hasSession) {
      $title.Text = 'DSH Music'
      $artist.Text = '未在播放'
      $badge.Text = ''
      $play.Text = '▶'
      $cover.Image = $null
      return
    }
    $title.Text = [string]$state.title
    $artist.Text = [string]$state.artist
    $play.Text = if ($state.playing) { '⏸' } else { '▶' }
    $badge.Text = if ($state.source -eq 'panel') { 'DSH' } else { 'SYS' }
    if (-not $script:seekDragging -and -not $seek.Focused) {
      $seek.Value = [Math]::Max(0, [Math]::Min(1000, [int](($state.position / [Math]::Max(1, $state.duration)) * 1000)))
    }
    $cur.Text = Format-Time $state.position
    $dur.Text = Format-Time $state.duration
    if (-not $script:volDragging) {
      $vol.Value = [Math]::Max(0, [Math]::Min(100, [int]([double]$state.volume * 100)))
      $volValue.Text = [string]$vol.Value
    }
    if ($state.coverUrl -and $state.coverUrl -ne $lastCover) {
      $script:lastCover = [string]$state.coverUrl
      try {
        $u = if ($state.coverUrl -like 'http*') { $state.coverUrl } else { "$base$($state.coverUrl)" }
        $bytes = (New-Object System.Net.WebClient).DownloadData($u)
        $ms = New-Object System.IO.MemoryStream(,$bytes)
        $img = [System.Drawing.Image]::FromStream($ms)
        if ($cover.Image) { $cover.Image.Dispose() }
        $cover.Image = $img
      } catch { }
    }
  } catch { }
}

$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 800
$timer.Add_Tick({ Refresh-Float })
$timer.Start()

$prev.Add_Click({ Invoke-FloatCommand 'prev' })
$next.Add_Click({ Invoke-FloatCommand 'next' })
$play.Add_Click({ Invoke-FloatCommand 'toggle' })
$vol.Add_MouseDown({ $script:volDragging = $true })
$vol.Add_ValueChanged({ $volValue.Text = [string]$vol.Value })
$vol.Add_MouseUp({
  $script:volDragging = $false
  Invoke-FloatCommand 'volume' ([double]$vol.Value / 100)
})
$seek.Add_MouseDown({ $script:seekDragging = $true })
$seek.Add_MouseUp({
  $script:seekDragging = $false
  if ($state -and $state.duration) { Invoke-FloatCommand 'seek' ([double]$state.duration * $seek.Value / 1000) }
})
$speaker.Add_Click({ Invoke-FloatCommand 'mute' })

$form.Add_Shown({
  Refresh-Float
  [DshFloatNative]::SetWindowPos($form.Handle, [IntPtr](-1), 0, 0, 0, 0, 0x0013) | Out-Null
})

[System.Windows.Forms.Application]::Run($form)
