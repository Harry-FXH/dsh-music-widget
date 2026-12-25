param(
  [Parameter(Mandatory = $true)][string]$Url
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Web
Add-Type -AssemblyName System.Net.Http

$uri = [Uri]$Url
$base = $uri.GetLeftPart([UriPartial]::Authority)
$token = [System.Web.HttpUtility]::ParseQueryString($uri.Query).Get('token')
if (-not $token) { throw 'missing float token' }

Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class DshFloatNative {
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
  [DllImport("user32.dll")] public static extern bool ReleaseCapture();
  [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr hWnd, int msg, IntPtr wParam, IntPtr lParam);
  [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr hWnd, int nIndex);
  [DllImport("user32.dll")] public static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);
}
'@

[System.Windows.Forms.Application]::EnableVisualStyles()
$form = New-Object System.Windows.Forms.Form
$form.Text = 'DSH Music'
$form.ClientSize = New-Object System.Drawing.Size(400, 264)
$form.StartPosition = [System.Windows.Forms.FormStartPosition]::Manual
$form.FormBorderStyle = [System.Windows.Forms.FormBorderStyle]::None
$form.MaximizeBox = $false
$form.MinimizeBox = $true
$form.BackColor = [System.Drawing.Color]::FromArgb(11, 13, 20)
$form.ForeColor = [System.Drawing.Color]::White
$form.TopMost = $true
$screen = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
$form.Location = New-Object System.Drawing.Point(($screen.Right - 430), ($screen.Top + 24))

# Remembered position: stored in the plugin data dir and restored on next open,
# clamped back into the virtual desktop so a disconnected monitor can't strand
# the window off-screen.
$posFile = Join-Path (Join-Path $env:LOCALAPPDATA 'dsh-music-widget') 'float-position.json'
function Read-SavedFloatPosition {
  try {
    if (-not (Test-Path -LiteralPath $posFile)) { return $null }
    $saved = Get-Content -LiteralPath $posFile -Raw -ErrorAction Stop | ConvertFrom-Json
    $x = [int]$saved.x
    $y = [int]$saved.y
    $vs = [System.Windows.Forms.SystemInformation]::VirtualScreen
    if ($x -lt ($vs.Left - $form.Width + 80)) { $x = $vs.Left }
    if ($x -gt ($vs.Right - 80)) { $x = $vs.Right - $form.Width }
    if ($y -lt ($vs.Top - 10)) { $y = $vs.Top }
    if ($y -gt ($vs.Bottom - 40)) { $y = $vs.Bottom - $form.Height }
    return New-Object System.Drawing.Point($x, $y)
  } catch { return $null }
}
$savedPos = Read-SavedFloatPosition
if ($savedPos) { $form.Location = $savedPos }

$cover = New-Object System.Windows.Forms.PictureBox
$cover.Location = New-Object System.Drawing.Point(14, 16)
$cover.Size = New-Object System.Drawing.Size(88, 88)
$cover.SizeMode = [System.Windows.Forms.PictureBoxSizeMode]::Zoom
$cover.BackColor = [System.Drawing.Color]::FromArgb(24, 28, 40)
$form.Controls.Add($cover)

$titleClip = New-Object System.Windows.Forms.Panel
$titleClip.Location = New-Object System.Drawing.Point(112, 18)
$titleClip.Size = New-Object System.Drawing.Size(250, 24)
$titleClip.BackColor = $form.BackColor
$form.Controls.Add($titleClip)

$title = New-Object System.Windows.Forms.Label
$title.Location = New-Object System.Drawing.Point(0, 0)
$title.AutoSize = $true
$title.AutoEllipsis = $false
$title.Font = New-Object System.Drawing.Font('Microsoft YaHei UI', 11, [System.Drawing.FontStyle]::Bold)
$titleClip.Controls.Add($title)

$artistClip = New-Object System.Windows.Forms.Panel
$artistClip.Location = New-Object System.Drawing.Point(112, 46)
$artistClip.Size = New-Object System.Drawing.Size(250, 22)
$artistClip.BackColor = $form.BackColor
$form.Controls.Add($artistClip)

$artist = New-Object System.Windows.Forms.Label
$artist.Location = New-Object System.Drawing.Point(0, 0)
$artist.AutoSize = $true
$artist.AutoEllipsis = $false
$artist.Font = New-Object System.Drawing.Font('Microsoft YaHei UI', 8.5)
$artist.ForeColor = [System.Drawing.Color]::FromArgb(190, 196, 212)
$artistClip.Controls.Add($artist)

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

$script:lyricFont = New-Object System.Drawing.Font('Microsoft YaHei UI', 9, [System.Drawing.FontStyle]::Bold)
$lyricToggle = New-Object System.Windows.Forms.Panel
$lyricToggle.Location = New-Object System.Drawing.Point(276, 86)
$lyricToggle.Size = New-Object System.Drawing.Size(24, 22)
$lyricToggle.Visible = $false
$lyricToggle.Cursor = [System.Windows.Forms.Cursors]::Hand
$form.Controls.Add($lyricToggle)
$lyricToggle.Add_Paint({
  param($sender, $e)
  $g = $e.Graphics
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $w = $sender.ClientSize.Width
  $h = $sender.ClientSize.Height
  $textColor = if ($script:hasLyrics) {
    [System.Drawing.Color]::White
  } else {
    [System.Drawing.Color]::FromArgb(124, 128, 142)
  }
  $flags = [System.Windows.Forms.TextFormatFlags]::HorizontalCenter -bor [System.Windows.Forms.TextFormatFlags]::VerticalCenter
  [System.Windows.Forms.TextRenderer]::DrawText($g, '词', $script:lyricFont, (New-Object System.Drawing.Rectangle(0, 0, $w, $h)), $textColor, $flags)
  if (-not $script:hasLyrics) {
    $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(124, 128, 142), 1.4)
    $g.DrawLine($pen, 2, 2, ($w - 3), ($h - 3))
    $pen.Dispose()
  } elseif (-not $script:lyricsEnabled) {
    $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(70, 78, 96), 1)
    $g.DrawRectangle($pen, 0, 0, ($w - 1), ($h - 1))
    $pen.Dispose()
  }
})
$lyricToggle.Add_Click({
  if (-not $script:hasLyrics) { return }
  $script:lyricsEnabled = -not $script:lyricsEnabled
  Update-LyricsPanel
})

$badge = New-Object System.Windows.Forms.Label
$badge.Location = New-Object System.Drawing.Point(330, 86)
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

$speaker = New-Object System.Windows.Forms.Button
$speaker.Location = New-Object System.Drawing.Point(10, 126)
$speaker.Size = New-Object System.Drawing.Size(32, 28)
$speaker.Text = '🔊'
$speaker.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
$speaker.FlatAppearance.BorderSize = 0
$speaker.BackColor = $form.BackColor
$speaker.ForeColor = [System.Drawing.Color]::White
$speaker.Font = New-Object System.Drawing.Font('Segoe UI Symbol', 10)
$speaker.TabStop = $false
$speaker.Cursor = [System.Windows.Forms.Cursors]::Hand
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
$volValue.Location = New-Object System.Drawing.Point(346, 128)
$volValue.Size = New-Object System.Drawing.Size(40, 24)
$volValue.TextAlign = [System.Drawing.ContentAlignment]::MiddleRight
$volValue.Font = New-Object System.Drawing.Font('Microsoft YaHei UI', 8.5, [System.Drawing.FontStyle]::Bold)
$form.Controls.Add($volValue)

$cur = New-Object System.Windows.Forms.Label
$cur.Location = New-Object System.Drawing.Point(14, 164)
$cur.Size = New-Object System.Drawing.Size(48, 18)
$cur.Font = New-Object System.Drawing.Font('Microsoft YaHei UI', 8)
$form.Controls.Add($cur)

$dur = New-Object System.Windows.Forms.Label
$dur.Location = New-Object System.Drawing.Point(338, 164)
$dur.Size = New-Object System.Drawing.Size(48, 18)
$dur.TextAlign = [System.Drawing.ContentAlignment]::MiddleRight
$dur.Font = New-Object System.Drawing.Font('Microsoft YaHei UI', 8)
$form.Controls.Add($dur)

$script:adjustStep = 10
$script:adjustButtons = @()

function Update-AdjustButtons {
  foreach ($pair in $script:adjustButtons) {
    $selected = ([int]$pair.Value -eq [int]$script:adjustStep)
    $pair.Button.BackColor = if ($selected) { [System.Drawing.Color]::FromArgb(64, 112, 214) } else { [System.Drawing.Color]::FromArgb(24, 28, 40) }
    $pair.Button.ForeColor = if ($selected) { [System.Drawing.Color]::White } else { [System.Drawing.Color]::FromArgb(188, 194, 210) }
  }
}

function New-AdjustButton([string]$text, [int]$x, [int]$w) {
  $b = New-Object System.Windows.Forms.Button
  $b.Text = $text
  $b.Location = New-Object System.Drawing.Point($x, 160)
  $b.Size = New-Object System.Drawing.Size($w, 22)
  $b.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
  $b.FlatAppearance.BorderSize = 0
  $b.BackColor = [System.Drawing.Color]::FromArgb(24, 28, 40)
  $b.ForeColor = [System.Drawing.Color]::FromArgb(188, 194, 210)
  $b.Font = New-Object System.Drawing.Font('Microsoft YaHei UI', 8)
  $b.TabStop = $false
  $b.Cursor = [System.Windows.Forms.Cursors]::Hand
  $form.Controls.Add($b)
  return $b
}

$adjustBack = New-AdjustButton '←' 128 22
$adjust5 = New-AdjustButton '5' 156 24
$adjust10 = New-AdjustButton '10' 186 26
$adjust30 = New-AdjustButton '30' 218 26
$adjustFwd = New-AdjustButton '→' 250 22
$script:adjustButtons = @(
  [pscustomobject]@{ Button = $adjust5; Value = 5 },
  [pscustomobject]@{ Button = $adjust10; Value = 10 },
  [pscustomobject]@{ Button = $adjust30; Value = 30 }
)
Update-AdjustButtons

$seek = New-Object System.Windows.Forms.TrackBar
$seek.Location = New-Object System.Drawing.Point(14, 204)
$seek.Size = New-Object System.Drawing.Size(372, 30)
$seek.Minimum = 0
$seek.Maximum = 1000
$seek.TickStyle = [System.Windows.Forms.TickStyle]::None
$seek.AutoSize = $false
$form.Controls.Add($seek)

$chorus = New-Object System.Windows.Forms.Button
$chorus.Text = '▲'
$chorus.Size = New-Object System.Drawing.Size(24, 18)
$chorus.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
$chorus.FlatAppearance.BorderSize = 0
$chorus.BackColor = $form.BackColor
$chorus.ForeColor = [System.Drawing.Color]::FromArgb(86, 160, 255)
$chorus.Font = New-Object System.Drawing.Font('Segoe UI Symbol', 10)
$chorus.TabStop = $false
$chorus.Cursor = [System.Windows.Forms.Cursors]::Hand
$chorus.Visible = $false
$form.Controls.Add($chorus)

$lyricsPanel = New-Object System.Windows.Forms.Panel
$lyricsPanel.Location = New-Object System.Drawing.Point(0, 264)
$lyricsPanel.Size = New-Object System.Drawing.Size(400, 108)
$lyricsPanel.BackColor = $form.BackColor
$lyricsPanel.Visible = $false
$form.Controls.Add($lyricsPanel)

$lyricSep = New-Object System.Windows.Forms.Panel
$lyricSep.Location = New-Object System.Drawing.Point(16, 0)
$lyricSep.Size = New-Object System.Drawing.Size(368, 1)
$lyricSep.BackColor = [System.Drawing.Color]::FromArgb(48, 54, 68)
$lyricsPanel.Controls.Add($lyricSep)

$lyricClip = New-Object System.Windows.Forms.Panel
$lyricClip.Location = New-Object System.Drawing.Point(16, 9)
$lyricClip.Size = New-Object System.Drawing.Size(368, 30)
$lyricClip.BackColor = $form.BackColor
$lyricsPanel.Controls.Add($lyricClip)

$lyricText = New-Object System.Windows.Forms.Label
$lyricText.Location = New-Object System.Drawing.Point(0, 0)
$lyricText.AutoSize = $true
$lyricText.Font = New-Object System.Drawing.Font('Microsoft YaHei UI', 11)
$lyricText.ForeColor = [System.Drawing.Color]::White
$lyricClip.Controls.Add($lyricText)

$transClip = New-Object System.Windows.Forms.Panel
$transClip.Location = New-Object System.Drawing.Point(16, 43)
$transClip.Size = New-Object System.Drawing.Size(368, 24)
$transClip.BackColor = $form.BackColor
$lyricsPanel.Controls.Add($transClip)

$transText = New-Object System.Windows.Forms.Label
$transText.Location = New-Object System.Drawing.Point(0, 0)
$transText.AutoSize = $true
$transText.Font = New-Object System.Drawing.Font('Microsoft YaHei UI', 9)
$transText.ForeColor = [System.Drawing.Color]::FromArgb(170, 176, 194)
$transClip.Controls.Add($transText)

$calRow = New-Object System.Windows.Forms.Panel
$calRow.Location = New-Object System.Drawing.Point(16, 75)
$calRow.Size = New-Object System.Drawing.Size(368, 24)
$calRow.BackColor = $form.BackColor
$lyricsPanel.Controls.Add($calRow)

$script:lyricOffset = 500
$script:offsetDirtyUntil = [DateTime]::MinValue
$calDeltas = @(-250, -100, -25, -5, 5, 25, 100, 250)
$calIndex = 0
foreach ($delta in @(-250, -100, -25, -5)) {
  $button = New-Object System.Windows.Forms.Button
  $button.Location = New-Object System.Drawing.Point(($calIndex * 41), 0)
  $button.Size = New-Object System.Drawing.Size(38, 24)
  $button.Text = [string]$delta
  $button.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
  $button.FlatAppearance.BorderColor = [System.Drawing.Color]::FromArgb(58, 64, 78)
  $button.FlatAppearance.MouseOverBackColor = [System.Drawing.Color]::FromArgb(42, 46, 57)
  $button.BackColor = [System.Drawing.Color]::FromArgb(30, 34, 43)
  $button.ForeColor = [System.Drawing.Color]::White
  $button.Font = New-Object System.Drawing.Font('Segoe UI', 7.5)
  $button.TabStop = $false
  $button.Cursor = [System.Windows.Forms.Cursors]::Hand
  $button.Add_Click({ Apply-LyricOffset ((Get-CalibrationBase) + $delta) }.GetNewClosure())
  $calRow.Controls.Add($button)
  $calIndex++
}

$calBox = New-Object System.Windows.Forms.TextBox
$calBox.Location = New-Object System.Drawing.Point(164, 0)
$calBox.Size = New-Object System.Drawing.Size(38, 24)
$calBox.Text = '500'
$calBox.TextAlign = [System.Windows.Forms.HorizontalAlignment]::Center
$calBox.BorderStyle = [System.Windows.Forms.BorderStyle]::FixedSingle
$calBox.BackColor = [System.Drawing.Color]::FromArgb(36, 54, 82)
$calBox.ForeColor = [System.Drawing.Color]::White
$calBox.Font = New-Object System.Drawing.Font('Segoe UI', 8, [System.Drawing.FontStyle]::Bold)
$calBox.TabStop = $false
$calBox.Add_KeyDown({
  param($sender, $e)
  if ($e.KeyCode -eq [System.Windows.Forms.Keys]::Enter) {
    $e.SuppressKeyPress = $true
    $value = 0
    if ([int]::TryParse($calBox.Text, [ref]$value)) { Apply-LyricOffset $value }
    $form.ActiveControl = $null
  }
})
$calBox.Add_LostFocus({
  $value = 0
  if ([int]::TryParse($calBox.Text, [ref]$value)) { Apply-LyricOffset $value }
  else { $calBox.Text = [string]$script:lyricOffset }
})
$calRow.Controls.Add($calBox)
$calIndex++

foreach ($delta in @(5, 25, 100, 250)) {
  $button = New-Object System.Windows.Forms.Button
  $button.Location = New-Object System.Drawing.Point(($calIndex * 41), 0)
  $button.Size = New-Object System.Drawing.Size(38, 24)
  $button.Text = ('+{0}' -f $delta)
  $button.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
  $button.FlatAppearance.BorderColor = [System.Drawing.Color]::FromArgb(58, 64, 78)
  $button.FlatAppearance.MouseOverBackColor = [System.Drawing.Color]::FromArgb(42, 46, 57)
  $button.BackColor = [System.Drawing.Color]::FromArgb(30, 34, 43)
  $button.ForeColor = [System.Drawing.Color]::White
  $button.Font = New-Object System.Drawing.Font('Segoe UI', 7.5)
  $button.TabStop = $false
  $button.Cursor = [System.Windows.Forms.Cursors]::Hand
  $button.Add_Click({ Apply-LyricOffset ((Get-CalibrationBase) + $delta) }.GetNewClosure())
  $calRow.Controls.Add($button)
  $calIndex++
}

$state = $null
$lastCover = ''
$script:volDragging = $false
$script:seekDragging = $false

function Format-Time([double]$sec) {
  if ($sec -lt 0 -or [double]::IsNaN($sec)) { return '0:00' }
  $s = [int][Math]::Floor($sec)
  return ('{0}:{1:00}' -f [int][Math]::Floor($s / 60), ($s % 60))
}

$script:marquees = @()
$script:lyricsOpen = $false

function Add-Marquee($label, $clip, [string]$mode) {
  $item = [pscustomobject]@{
    Label = $label
    Clip = $clip
    Mode = $mode
    Offset = 0
    Phase = 'pause'
    Ticks = 0
    Text = ''
  }
  $script:marquees += $item
  return $item
}

$script:lyricsEnabled = $true
$script:hasLyrics = $false
$script:isPanel = $false
$script:lyricAlign = 'center'

function Get-LyricLeft($item) {
  $textWidth = [System.Windows.Forms.TextRenderer]::MeasureText($item.Label.Text, $item.Label.Font).Width
  $labelWidth = [Math]::Max($item.Label.Width, $textWidth)
  $free = $item.Clip.Width - $labelWidth
  if ($free -le 0) { return 0 }
  switch ($script:lyricAlign) {
    'left' { return 0 }
    'right' { return [int]$free }
    default { return [int]($free / 2) }
  }
}

function Align-LyricLabels {
  foreach ($m in @($script:lyricMarquee, $script:transMarquee)) {
    if ($null -eq $m) { continue }
    $textWidth = [System.Windows.Forms.TextRenderer]::MeasureText($m.Label.Text, $m.Label.Font).Width
    $labelWidth = [Math]::Max($m.Label.Width, $textWidth)
    if ($labelWidth -le $m.Clip.Width) {
      $m.Label.Left = Get-LyricLeft $m
    } else {
      $m.Label.Left = -$m.Offset
    }
  }
}

function Set-MarqueeText($item, [string]$text) {
  if ($null -eq $item) { return }
  if ($item.Label.Text -eq $text) { return }
  $item.Label.Text = $text
  $item.Offset = 0
  $item.Phase = 'pause'
  $item.Ticks = 0
  $textWidth = [System.Windows.Forms.TextRenderer]::MeasureText($text, $item.Label.Font).Width
  $labelWidth = [Math]::Max($item.Label.Width, $textWidth)
  if ($item.Mode -eq 'once' -and $labelWidth -le $item.Clip.Width) {
    $item.Label.Left = Get-LyricLeft $item
  } else {
    $item.Label.Left = 0
  }
}

function Set-LyricsVisible([bool]$visible) {
  if ($script:lyricsOpen -eq $visible) { return }
  $script:lyricsOpen = $visible
  $lyricsPanel.Visible = $visible
  $height = if ($visible) { 372 } else { 264 }
  $form.ClientSize = New-Object System.Drawing.Size(400, $height)
}

function Update-LyricsPanel {
  $lyricToggle.Visible = $script:isPanel
  if ($script:isPanel) {
    $lyricToggle.BackColor = if ($script:lyricsEnabled -and $script:hasLyrics) {
      [System.Drawing.Color]::FromArgb(64, 112, 214)
    } else {
      [System.Drawing.Color]::Black
    }
    $lyricToggle.Cursor = if ($script:hasLyrics) {
      [System.Windows.Forms.Cursors]::Hand
    } else {
      [System.Windows.Forms.Cursors]::No
    }
    $lyricToggle.Invalidate()
  }
  Set-LyricsVisible ($script:isPanel -and $script:lyricsEnabled -and $script:hasLyrics)
}

$script:pendingCommands = New-Object System.Collections.ArrayList
$script:spinFrame = 0
$script:waitForState = $false
$script:waitAfter = [DateTime]::MinValue
$script:waitDeadline = [DateTime]::MinValue
$script:lastOkAt = [DateTime]::UtcNow
$script:lastTargetCheck = [DateTime]::MinValue
$script:stateTask = $null
$script:stateTaskStarted = [DateTime]::MinValue
$script:stateClient = $null
$script:coverTask = $null
$script:coverTaskStarted = [DateTime]::MinValue
$script:coverClient = $null
$script:closedFailSince = $null
$script:displayPosition = 0.0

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
      $script:waitForState = $true
      $script:waitAfter = [DateTime]::UtcNow.AddMilliseconds(550)
      $script:waitDeadline = [DateTime]::UtcNow.AddSeconds(3)
    } elseif (([DateTime]::UtcNow - $entry.Started).TotalSeconds -gt 3) {
      # A command that never answers must not freeze the whole window forever.
      try { $entry.Client.CancelAsync() } catch { }
      try { $entry.Client.Dispose() } catch { }
      [void]$script:pendingCommands.Remove($entry)
    }
  }
  if ($script:waitForState -and [DateTime]::UtcNow -gt $script:waitDeadline) {
    $script:waitForState = $false
  }
  if ($script:pendingCommands.Count -eq 0 -and -not $script:waitForState) {
    $spinner.Visible = $false
    $spinTimer.Stop()
  }
})

function Get-CalibrationBase() {
  $parsed = 0
  if ([int]::TryParse($calBox.Text, [ref]$parsed)) {
    return [Math]::Max(-2000, [Math]::Min(2000, $parsed))
  }
  return $script:lyricOffset
}

function Apply-LyricOffset([int]$value) {
  $value = [Math]::Max(-2000, [Math]::Min(2000, $value))
  $script:lyricOffset = $value
  $script:offsetDirtyUntil = [DateTime]::UtcNow.AddSeconds(1.2)
  if (-not $calBox.Focused) { $calBox.Text = [string]$value }
  Invoke-FloatCommand 'lyric-offset' $value
}

function Invoke-FloatCommand([string]$action, $value = $null) {
  try {
    $body = @{ action = $action }
    if ($null -ne $value) { $body.value = $value }
    $json = $body | ConvertTo-Json -Compress
    $client = New-Object System.Net.WebClient
    $client.Headers['Content-Type'] = 'application/json'
    $task = $client.UploadStringTaskAsync("$base/music-widget/float/command?token=$token", 'POST', $json)
    [void]$script:pendingCommands.Add([pscustomobject]@{ Task = $task; Client = $client; Started = [DateTime]::UtcNow })
    $spinner.Visible = $true
    $spinner.BringToFront()
    if (-not $spinTimer.Enabled) { $spinTimer.Start() }
  } catch { }
}

function Get-FetchFailureKind($err) {
  # closed: the DSH host process is gone (connection refused).
  # token:  the host is alive but reloaded the plugin (new token) - wait for float-target.json.
  # busy:   the host is alive but busy; never treat as gone.
  $e = $err.Exception
  for ($i = 0; $i -lt 8 -and $null -ne $e; $i++) {
    if ($e -is [System.Net.WebException]) {
      if ($e.Status -eq [System.Net.WebExceptionStatus]::ConnectFailure) { return 'closed' }
      if ($e.Status -eq [System.Net.WebExceptionStatus]::Timeout) { return 'busy' }
      if ($e.Response) {
        try {
          $code = [int]$e.Response.StatusCode
          if ($code -eq 403 -or $code -eq 401) { return 'token' }
          if ($code -ge 500) { return 'busy' }
        } catch { }
      }
    }
    if ($e -is [System.Net.Sockets.SocketException]) {
      $se = [string]$e.SocketErrorCode
      if ($se -eq 'ConnectionRefused' -or $se -eq 'HostNotFound' -or $se -eq 'NetworkUnreachable' -or $se -eq 'NetworkDown' -or $se -eq 'TimedOut') { return 'closed' }
    }
    if ($e -is [System.Threading.Tasks.TaskCanceledException]) { return 'busy' }
    $e = $e.InnerException
  }
  $msg = [string]$err.Exception.Message
  if ($msg -match '403|401|Forbidden|Unauthorized') { return 'token' }
  return 'busy'
}

function Handle-StateFailure($err) {
  $kind = Get-FetchFailureKind $err
  if ($kind -eq 'closed') {
    if ($null -eq $script:closedFailSince) { $script:closedFailSince = [DateTime]::UtcNow }
    if (([DateTime]::UtcNow - $script:closedFailSince).TotalSeconds -gt 8) {
      # The host process is gone. This window's token can never recover: close it.
      try { $form.Close() } catch { }
    }
  } elseif ($kind -eq 'token') {
    $script:closedFailSince = $null
    # Waiting for the renderer to publish a fresh token through float-target.json.
    if (([DateTime]::UtcNow - $script:lastOkAt).TotalSeconds -gt 75) {
      try { $form.Close() } catch { }
    }
  } else {
    # Host is busy (long conversation loading); keep the window and retry later.
    $script:closedFailSince = $null
  }
}

function Start-StateFetch {
  try {
    $u = "$base/music-widget/float/state?token=$token"
    $script:stateTask = $script:stateClient.GetStringAsync($u)
    $script:stateTaskStarted = [DateTime]::UtcNow
  } catch {
    $script:stateTask = $null
  }
}

function Refresh-Float {
  if ($form.IsDisposed) { return }
  if ($script:pendingCommands.Count -gt 0) { return }
  if ($null -eq $script:stateClient) {
    try { $script:stateClient = New-Object System.Net.Http.HttpClient } catch { $script:stateClient = $null; return }
    try { $script:stateClient.Timeout = [TimeSpan]::FromSeconds(60) } catch { }
  }
  # Follow a token published by the renderer (workspace switch reloads the plugin in-process).
  try {
    if (([DateTime]::UtcNow - $script:lastTargetCheck).TotalMilliseconds -gt 700) {
      $script:lastTargetCheck = [DateTime]::UtcNow
      $tf = Join-Path (Join-Path $env:LOCALAPPDATA 'dsh-music-widget') 'float-target.json'
      if (Test-Path -LiteralPath $tf) {
        $t = [System.IO.File]::ReadAllText($tf)
        if ($t) {
          $obj = $t | ConvertFrom-Json
          $age = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() - [double]$obj.at
          if ($age -ge -2000 -and $age -lt 15000 -and $obj.token -and $obj.base) {
            if ([string]$obj.base -ne $base -or [string]$obj.token -ne $token) {
              $script:base = [string]$obj.base
              $script:token = [string]$obj.token
              $script:lastCover = ''
              $script:lastOkAt = [DateTime]::UtcNow
              $script:closedFailSince = $null
              $script:stateTask = $null
              try { if ($script:coverClient) { $script:coverClient.CancelAsync() } } catch { }
              $script:coverTask = $null
            }
          }
        }
      }
    }
  } catch { }
  # Pick up an asynchronously downloaded cover.
  if ($null -ne $script:coverTask) {
    if ($script:coverTask.IsCompleted) {
      try {
        $bytes = $script:coverTask.GetAwaiter().GetResult()
        if ($bytes -and $bytes.Length -gt 0) {
          $ms = New-Object System.IO.MemoryStream(,$bytes)
          $img = [System.Drawing.Image]::FromStream($ms)
          if ($cover.Image) { $cover.Image.Dispose() }
          $cover.Image = $img
        }
      } catch { }
      $script:coverTask = $null
    } elseif (([DateTime]::UtcNow - $script:coverTaskStarted).TotalSeconds -gt 20) {
      try { if ($script:coverClient) { $script:coverClient.CancelAsync() } } catch { }
      $script:coverTask = $null
    }
  }
  $task = $script:stateTask
  if ($null -eq $task) {
    Start-StateFetch
    return
  }
  if (-not $task.IsCompleted) {
    if (([DateTime]::UtcNow - $script:stateTaskStarted).TotalSeconds -gt 75) { $script:stateTask = $null }
    return
  }
  $script:stateTask = $null
  try {
    $json = $task.GetAwaiter().GetResult()
    $res = $json | ConvertFrom-Json
    $script:lastOkAt = [DateTime]::UtcNow
    $script:closedFailSince = $null
    if ($script:waitForState) {
      if ([DateTime]::UtcNow -lt $script:waitAfter) { return }
      $script:waitForState = $false
      if ($script:pendingCommands.Count -eq 0) {
        $spinner.Visible = $false
        $spinTimer.Stop()
      }
    }
    $script:state = $res.state
    if (-not $state -or -not $state.hasSession) {
      $script:isPanel = $false
      $script:hasLyrics = $false
      Set-MarqueeText $script:titleMarquee 'DSH Music'
      Set-MarqueeText $script:artistMarquee '未在播放'
      Update-LyricsPanel
      $badge.Text = ''
      $speaker.Text = '🔊'
      $speaker.ForeColor = [System.Drawing.Color]::White
      $play.Text = '▶'
      $cover.Image = $null
      $chorus.Visible = $false
      return
    }
    # Interpolate between pushes so the clock and progress bar move every 100ms
    # without waiting for the widget's (possibly 500ms) sync tick.
    $displayPosition = [double]$state.position
    $clockAt = 0.0
    if ($state.PSObject.Properties['clockAt']) { $clockAt = [double]$state.clockAt }
    if ($state.playing -and -not [bool]$res.stale -and $clockAt -gt 0) {
      $elapsed = ([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() - $clockAt) / 1000
      if ($elapsed -gt 0) { $displayPosition += $elapsed }
    }
    if ([double]$state.duration -gt 0 -and $displayPosition -gt [double]$state.duration) {
      $displayPosition = [double]$state.duration
    }
    if ($displayPosition -lt 0) { $displayPosition = 0.0 }
    $script:displayPosition = $displayPosition
    $script:isPanel = $state.source -eq 'panel'
    if ($state.PSObject.Properties['lyricAlign']) {
      $incomingAlign = [string]$state.lyricAlign
      if ($incomingAlign -in @('left', 'center', 'right') -and $script:lyricAlign -ne $incomingAlign) {
        $script:lyricAlign = $incomingAlign
        Align-LyricLabels
      }
    }
    Set-MarqueeText $script:titleMarquee ([string]$state.title)
    Set-MarqueeText $script:artistMarquee ([string]$state.artist)
    $play.Text = if ($state.playing) { '⏸' } else { '▶' }
    $badge.Text = if ($state.source -eq 'panel') { 'DSH' } else { 'SYS' }
    $speaker.Text = if ($state.muted) { '🔇' } else { '🔊' }
    $speaker.ForeColor = if ($state.muted) { [System.Drawing.Color]::FromArgb(150, 155, 168) } else { [System.Drawing.Color]::White }
    if (-not $script:seekDragging -and -not $seek.Focused) {
      $seek.Value = [Math]::Max(0, [Math]::Min(1000, [int](($displayPosition / [Math]::Max(1, $state.duration)) * 1000)))
    }
    $cur.Text = Format-Time $displayPosition
    $dur.Text = Format-Time $state.duration
    $showChorus = $false
    $chorusAt = $null
    if ($state.PSObject.Properties['chorusStart']) { $chorusAt = $state.chorusStart }
    if ($null -ne $chorusAt -and [double]$state.duration -gt 0) {
      $chorusFraction = [double]$chorusAt / [double]$state.duration
      if ($chorusFraction -gt 0.015 -and $chorusFraction -lt 0.985) {
        $chorus.Left = [int]($seek.Left + $chorusFraction * ($seek.Width - $chorus.Width))
        $chorus.Top = $seek.Top + $seek.Height
        $showChorus = $true
      }
    }
    if ($chorus.Visible -ne $showChorus) { $chorus.Visible = $showChorus }
    $lyricLine = ''
    $lyricTranslation = ''
    $hasLyrics = $false
    if ($state.PSObject.Properties['lyricText']) { $lyricLine = [string]$state.lyricText }
    if ($state.PSObject.Properties['lyricTranslation']) { $lyricTranslation = [string]$state.lyricTranslation }
    if ($state.PSObject.Properties['hasLyrics']) { $hasLyrics = [bool]$state.hasLyrics }
    Set-MarqueeText $script:lyricMarquee $lyricLine
    Set-MarqueeText $script:transMarquee $lyricTranslation
    if ($state.PSObject.Properties['lyricOffset'] -and [DateTime]::UtcNow -gt $script:offsetDirtyUntil) {
      $incomingOffset = [int]$state.lyricOffset
      $script:lyricOffset = [Math]::Max(-2000, [Math]::Min(2000, $incomingOffset))
      if (-not $calBox.Focused) { $calBox.Text = [string]$script:lyricOffset }
    }
    $script:hasLyrics = $hasLyrics
    Update-LyricsPanel
    Align-LyricLabels
    if (-not $script:volDragging) {
      $vol.Value = [Math]::Max(0, [Math]::Min(100, [int]([double]$state.volume * 100)))
      $volValue.Text = [string]$vol.Value
    }
    if ($state.coverUrl -and $state.coverUrl -ne $lastCover) {
      $script:lastCover = [string]$state.coverUrl
      try {
        if ($null -eq $script:coverClient) { $script:coverClient = New-Object System.Net.WebClient }
        $u = if ($state.coverUrl -like 'http*') { $state.coverUrl } else { "$base$($state.coverUrl)" }
        $script:coverTask = $script:coverClient.DownloadDataTaskAsync($u)
        $script:coverTaskStarted = [DateTime]::UtcNow
      } catch { }
    }
  } catch {
    Handle-StateFailure $_
  }
}

$script:titleMarquee = Add-Marquee $title $titleClip 'bounce'
$script:artistMarquee = Add-Marquee $artist $artistClip 'bounce'
$script:lyricMarquee = Add-Marquee $lyricText $lyricClip 'once'
$script:transMarquee = Add-Marquee $transText $transClip 'once'

$marqueeTimer = New-Object System.Windows.Forms.Timer
$marqueeTimer.Interval = 45
$marqueeTimer.Add_Tick({
  foreach ($m in $script:marquees) {
    $textWidth = [System.Windows.Forms.TextRenderer]::MeasureText($m.Label.Text, $m.Label.Font).Width
    $labelWidth = [Math]::Max($m.Label.Width, $textWidth)
    $max = [Math]::Max(0, $labelWidth - $m.Clip.Width)
    if ($max -le 0) {
      $m.Offset = 0
      if ($m.Mode -eq 'once') {
        $m.Label.Left = Get-LyricLeft $m
      } else {
        $m.Label.Left = 0
      }
      $m.Phase = 'pause'
      $m.Ticks = 0
      continue
    }
    $m.Ticks++
    switch ($m.Phase) {
      'pause' {
        if ($m.Ticks -ge 28) { $m.Phase = 'left'; $m.Ticks = 0 }
      }
      'left' {
        $m.Offset = [Math]::Min($max, $m.Offset + 1)
        if ($m.Offset -ge $max) { $m.Phase = 'hold'; $m.Ticks = 0 }
      }
      'hold' {
        if ($m.Ticks -ge 66) {
          if ($m.Mode -eq 'bounce') { $m.Phase = 'right'; $m.Ticks = 0 }
          else { $m.Offset = 0; $m.Phase = 'pause'; $m.Ticks = 0 }
        }
      }
      'right' {
        $m.Offset = [Math]::Max(0, $m.Offset - 1)
        if ($m.Offset -le 0) { $m.Phase = 'pause'; $m.Ticks = 0 }
      }
    }
    $m.Label.Left = -$m.Offset
  }
})
$marqueeTimer.Start()

$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 100
$timer.Add_Tick({ Refresh-Float })
$timer.Start()

$prev.Add_Click({ Invoke-FloatCommand 'prev' })
$next.Add_Click({ Invoke-FloatCommand 'next' })
$play.Add_Click({ Invoke-FloatCommand 'toggle' })
function Get-TrackValue($bar, [int]$x) {
  $pad = 10
  $span = [Math]::Max(1, $bar.Width - 2 * $pad)
  $ratio = ($x - $pad) / [double]$span
  if ($ratio -lt 0) { $ratio = 0 }
  if ($ratio -gt 1) { $ratio = 1 }
  return [double]$bar.Minimum + $ratio * ([double]$bar.Maximum - [double]$bar.Minimum)
}

$vol.Add_MouseDown({ $script:volDragging = $true })
$vol.Add_ValueChanged({ $volValue.Text = [string]$vol.Value })
$vol.Add_MouseUp({
  param($sender, $e)
  $script:volDragging = $false
  $v = [int][Math]::Round((Get-TrackValue $vol $e.X))
  $vol.Value = [Math]::Max(0, [Math]::Min(100, $v))
  $volValue.Text = [string]$vol.Value
  Invoke-FloatCommand 'volume' ([double]$vol.Value / 100)
})
$seek.Add_MouseDown({ $script:seekDragging = $true })
$seek.Add_MouseUp({
  param($sender, $e)
  $script:seekDragging = $false
  $v = [int][Math]::Round((Get-TrackValue $seek $e.X))
  $seek.Value = [Math]::Max(0, [Math]::Min(1000, $v))
  if ($state -and $state.duration) { Invoke-FloatCommand 'seek' ([double]$state.duration * $seek.Value / 1000) }
})
$speaker.Add_Click({ Invoke-FloatCommand 'mute' })
$adjust5.Add_Click({ $script:adjustStep = 5; Update-AdjustButtons })
$adjust10.Add_Click({ $script:adjustStep = 10; Update-AdjustButtons })
$adjust30.Add_Click({ $script:adjustStep = 30; Update-AdjustButtons })
$adjustBack.Add_Click({
  if ($script:state -and $script:state.duration) {
    $target = [Math]::Max(0.0, [double]$script:displayPosition - [double]$script:adjustStep)
    Invoke-FloatCommand 'seek' $target
  }
})
$adjustFwd.Add_Click({
  if ($script:state -and $script:state.duration) {
    $target = [Math]::Min([double]$script:state.duration, [double]$script:displayPosition + [double]$script:adjustStep)
    Invoke-FloatCommand 'seek' $target
  }
})
$chorus.Add_Click({
  if ($script:state -and $null -ne $script:state.chorusStart) {
    Invoke-FloatCommand 'seek' ([double]$script:state.chorusStart)
  }
})

$form.Add_Shown({
  $form.ShowInTaskbar = $false
  Refresh-Float
  $form.TopMost = $true
  [DshFloatNative]::SetWindowPos($form.Handle, [IntPtr](-1), 0, 0, 0, 0, 0x0013) | Out-Null
})

function Start-FloatDrag {
  [void][DshFloatNative]::ReleaseCapture()
  [void][DshFloatNative]::SendMessage($form.Handle, 0xA1, [IntPtr]0x2, [IntPtr]::Zero)
}

function Enable-FloatDrag($control) {
  $control.Add_MouseDown({
    param($sender, $e)
    if ($e.Button -eq [System.Windows.Forms.MouseButtons]::Left) {
      Start-FloatDrag
    }
  })
}

$script:ghost = $false
$script:ghostHit = $false
$script:closeFont = New-Object System.Drawing.Font('Segoe UI', 11, [System.Drawing.FontStyle]::Bold)
$script:restoreFont = New-Object System.Drawing.Font('Segoe UI Symbol', 12, [System.Drawing.FontStyle]::Bold)
$GHOST_OPACITY = 0.5
$GHOST_TOGGLE_NORMAL = [System.Drawing.Color]::FromArgb(32, 36, 48)
$GHOST_TOGGLE_ACTIVE = [System.Drawing.Color]::FromArgb(58, 74, 110)

# Transparent ("ghost") mode: the whole window (cover included) turns
# semi-transparent and passes mouse input through (WS_EX_TRANSPARENT) while
# every element stays in place. The "透" chip and the close button (switched to
# ↺) stay clickable: a small poll watches the cursor and temporarily lifts
# click-through while it hovers either one, so the mode can always be switched
# back.
function Set-ClickThrough([bool]$on) {
  $h = $form.Handle
  $style = [DshFloatNative]::GetWindowLong($h, -20)
  $WS_EX_LAYERED = 0x80000
  $WS_EX_TRANSPARENT = 0x20
  if ($on) { $new = $style -bor $WS_EX_LAYERED -bor $WS_EX_TRANSPARENT }
  else { $new = $style -band (-bnot $WS_EX_TRANSPARENT) }
  if ($new -ne $style) {
    [void][DshFloatNative]::SetWindowLong($h, -20, $new)
    [void][DshFloatNative]::SetWindowPos($h, [IntPtr]::Zero, 0, 0, 0, 0, 0x37)
  }
}

function Set-Ghost([bool]$on) {
  if ($on -eq $script:ghost) { return }
  if ($on) {
    $script:ghost = $true
    $form.Opacity = $GHOST_OPACITY
    $script:ghostHit = $false
    Set-ClickThrough $true
    $ghostToggle.BackColor = $GHOST_TOGGLE_ACTIVE
    $ghostToggle.Invalidate()
    $close.Text = '↺'
    $close.Font = $script:restoreFont
    $close.BackColor = [System.Drawing.Color]::FromArgb(32, 36, 48)
    $close.ForeColor = [System.Drawing.Color]::White
    $close.Location = New-Object System.Drawing.Point(370, 2)
    $close.Size = New-Object System.Drawing.Size(28, 24)
  } else {
    $script:ghost = $false
    Set-ClickThrough $false
    $form.Opacity = 1.0
    $script:ghostHit = $false
    $ghostToggle.BackColor = $GHOST_TOGGLE_NORMAL
    $ghostToggle.Invalidate()
    $close.Text = '×'
    $close.Font = $script:closeFont
    $close.BackColor = $form.BackColor
    $close.ForeColor = [System.Drawing.Color]::FromArgb(190, 196, 212)
    $close.Location = New-Object System.Drawing.Point(374, 4)
    $close.Size = New-Object System.Drawing.Size(22, 22)
    Refresh-Float
  }
}

$close = New-Object System.Windows.Forms.Button
$close.Text = '×'
$close.Location = New-Object System.Drawing.Point(374, 4)
$close.Size = New-Object System.Drawing.Size(22, 22)
$close.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
$close.FlatAppearance.BorderSize = 0
$close.BackColor = $form.BackColor
$close.ForeColor = [System.Drawing.Color]::FromArgb(190, 196, 212)
$close.Font = $script:closeFont
$close.TabStop = $false
$close.Cursor = [System.Windows.Forms.Cursors]::Hand
$close.Add_Click({
  if ($script:ghost) { Set-Ghost $false } else { $form.Close() }
})
$form.Controls.Add($close)

$ghostToggle = New-Object System.Windows.Forms.Panel
$ghostToggle.Location = New-Object System.Drawing.Point(303, 86)
$ghostToggle.Size = New-Object System.Drawing.Size(24, 22)
$ghostToggle.BackColor = $GHOST_TOGGLE_NORMAL
$ghostToggle.Cursor = [System.Windows.Forms.Cursors]::Hand
$ghostToggle.Add_MouseEnter({ if (-not $script:ghost) { $ghostToggle.BackColor = [System.Drawing.Color]::FromArgb(42, 46, 57) } })
$ghostToggle.Add_MouseLeave({ if (-not $script:ghost) { $ghostToggle.BackColor = $GHOST_TOGGLE_NORMAL } })
$ghostToggle.Add_Paint({
  param($sender, $e)
  $g = $e.Graphics
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $flags = [System.Windows.Forms.TextFormatFlags]::HorizontalCenter -bor [System.Windows.Forms.TextFormatFlags]::VerticalCenter
  [System.Windows.Forms.TextRenderer]::DrawText($g, '透', $script:lyricFont, (New-Object System.Drawing.Rectangle(0, 0, $sender.ClientSize.Width, $sender.ClientSize.Height)), [System.Drawing.Color]::FromArgb(220, 226, 240), $flags)
})
$ghostToggle.Add_Click({ Set-Ghost (-not $script:ghost) })
$form.Controls.Add($ghostToggle)

# While in ghost mode the window is click-through, so it gets no mouse events
# at all; poll the cursor instead and lift click-through only over the toggle.
$ghostTimer = New-Object System.Windows.Forms.Timer
$ghostTimer.Interval = 80
$ghostTimer.Add_Tick({
  if ($form.IsDisposed -or -not $form.IsHandleCreated) { return }
  if (-not $script:ghost) { return }
  $p = $form.PointToClient([System.Windows.Forms.Cursor]::Position)
  $over = $false
  foreach ($r in @($ghostToggle.Bounds, $close.Bounds)) {
    if ($p.X -ge $r.Left -and $p.X -le $r.Right -and $p.Y -ge $r.Top -and $p.Y -le $r.Bottom) { $over = $true }
  }
  if ($over -and -not $script:ghostHit) {
    $script:ghostHit = $true
    Set-ClickThrough $false
    $ghostToggle.BackColor = $GHOST_TOGGLE_ACTIVE
    $ghostToggle.Invalidate()
  } elseif (-not $over -and $script:ghostHit) {
    $script:ghostHit = $false
    Set-ClickThrough $true
    $ghostToggle.BackColor = $GHOST_TOGGLE_ACTIVE
    $ghostToggle.Invalidate()
  }
})
$ghostTimer.Start()

$form.Add_MouseDown({
  param($sender, $e)
  if ($e.Button -eq [System.Windows.Forms.MouseButtons]::Left -and $e.Y -le 160) {
    Start-FloatDrag
  }
})

foreach ($dragControl in @($cover, $titleClip, $title, $artistClip, $artist, $badge, $spinner)) {
  Enable-FloatDrag $dragControl
}

# Persist the window position shortly after it settles (dragging keeps moving
# it), and once more when the window closes.
$script:posDirty = $false
function Save-FloatPosition {
  try {
    $dir = Split-Path -Parent $posFile
    if (-not (Test-Path -LiteralPath $dir)) { [void](New-Item -ItemType Directory -Force -Path $dir) }
    $json = '{"x":' + $form.Location.X + ',"y":' + $form.Location.Y + '}'
    [System.IO.File]::WriteAllText($posFile, $json, (New-Object System.Text.UTF8Encoding($false)))
  } catch {}
}
$posTimer = New-Object System.Windows.Forms.Timer
$posTimer.Interval = 500
$posTimer.Add_Tick({
  if ($form.IsDisposed) { return }
  if (-not $script:posDirty) { return }
  $script:posDirty = $false
  Save-FloatPosition
})
$form.Add_LocationChanged({
  if (-not $form.Visible) { return }
  $script:posDirty = $true
})
$form.Add_FormClosing({
  $script:posDirty = $false
  Save-FloatPosition
})
$form.Add_FormClosed({
  try { $ghostTimer.Stop(); $ghostTimer.Dispose() } catch {}
  try { $posTimer.Stop(); $posTimer.Dispose() } catch {}
})
$posTimer.Start()

[System.Windows.Forms.Application]::Run($form)
