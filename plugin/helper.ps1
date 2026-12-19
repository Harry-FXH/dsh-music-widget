param(
  [Parameter(Mandatory = $true)][string]$DataDir,
  [int]$ParentPid = 0
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$null = New-Item -ItemType Directory -Force -Path $DataDir

# Only one helper may own the shared command/state files. A second helper
# exits immediately; the mutex is released by the OS if this process dies.
try {
  $script:HelperMutex = [System.Threading.Mutex]::new($false, 'Local\dsh-music-widget-helper')
  if (-not $script:HelperMutex.WaitOne(0)) {
    # Another helper owns the shared files. Stay alive and wait for ownership
    # instead of exiting, otherwise a second host instance would respawn us
    # every few seconds in a tight loop.
    while ($true) {
      Start-Sleep -Milliseconds 1000
      if ($ParentPid -gt 0 -and $null -eq (Get-Process -Id $ParentPid -ErrorAction SilentlyContinue)) { exit 0 }
      try {
        if ($script:HelperMutex.WaitOne(0)) { break }
      } catch [System.Threading.AbandonedMutexException] {
        break
      }
    }
  }
} catch [System.Threading.AbandonedMutexException] {
  # Ownership was granted by the abandoned mutex; continue.
}
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
$OutputEncoding = [Console]::OutputEncoding

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and
  $_.GetParameters().Count -eq 1 -and
  $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]

function Await($WinRtTask, $ResultType) {
  $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
  $netTask = $asTask.Invoke($null, @($WinRtTask))
  $netTask.Wait(-1) | Out-Null
  $netTask.Result
}

Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
public class MMDeviceEnumeratorComObject { }

[ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IMMDeviceEnumerator
{
    int EnumAudioEndpoints(int dataFlow, int stateMask, out IntPtr devices);
    int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice endpoint);
    int GetDevice(string id, out IMMDevice device);
    int RegisterEndpointNotificationCallback(IntPtr client);
    int UnregisterEndpointNotificationCallback(IntPtr client);
}

[ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IMMDevice
{
    int Activate(ref Guid iid, int clsCtx, IntPtr activationParams, [MarshalAs(UnmanagedType.IUnknown)] out object instance);
    int OpenPropertyStore(int access, out IntPtr store);
    int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id);
    int GetState(out int state);
}

[ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IAudioEndpointVolume
{
    int RegisterControlChangeNotify(IntPtr notify);
    int UnregisterControlChangeNotify(IntPtr notify);
    int GetChannelCount(out uint count);
    int SetMasterVolumeLevel(float levelDb, ref Guid eventContext);
    int SetMasterVolumeLevelScalar(float level, ref Guid eventContext);
    int GetMasterVolumeLevel(out float levelDb);
    int GetMasterVolumeLevelScalar(out float level);
    int SetChannelVolumeLevel(uint channel, float levelDb, ref Guid eventContext);
    int SetChannelVolumeLevelScalar(uint channel, float level, ref Guid eventContext);
    int GetChannelVolumeLevel(uint channel, out float levelDb);
    int GetChannelVolumeLevelScalar(uint channel, out float level);
    int SetMute([MarshalAs(UnmanagedType.Bool)] bool mute, ref Guid eventContext);
    int GetMute([MarshalAs(UnmanagedType.Bool)] out bool mute);
    int GetVolumeStepInfo(out uint step, out uint stepCount);
    int VolumeStepUp(ref Guid eventContext);
    int VolumeStepDown(ref Guid eventContext);
    int QueryHardwareSupport(out uint mask);
    int GetVolumeRange(out float min, out float max, out float increment);
}

public static class AudioEndpoint
{
    private static IAudioEndpointVolume Open()
    {
        var enumerator = (IMMDeviceEnumerator)new MMDeviceEnumeratorComObject();
        IMMDevice device;
        int hr = enumerator.GetDefaultAudioEndpoint(0, 1, out device);
        Marshal.ThrowExceptionForHR(hr);
        Guid iid = typeof(IAudioEndpointVolume).GUID;
        object obj;
        hr = device.Activate(ref iid, 0x17, IntPtr.Zero, out obj);
        Marshal.ThrowExceptionForHR(hr);
        return (IAudioEndpointVolume)obj;
    }

    public static float GetVolume()
    {
        IAudioEndpointVolume volume = Open();
        float level;
        int hr = volume.GetMasterVolumeLevelScalar(out level);
        Marshal.ThrowExceptionForHR(hr);
        return level;
    }

    public static bool GetMute()
    {
        IAudioEndpointVolume volume = Open();
        bool muted;
        int hr = volume.GetMute(out muted);
        Marshal.ThrowExceptionForHR(hr);
        return muted;
    }

    public static void SetVolume(float level)
    {
        IAudioEndpointVolume volume = Open();
        Guid context = Guid.NewGuid();
        int hr = volume.SetMasterVolumeLevelScalar(Math.Max(0f, Math.Min(1f, level)), ref context);
        Marshal.ThrowExceptionForHR(hr);
    }

    public static void SetMute(bool muted)
    {
        IAudioEndpointVolume volume = Open();
        Guid context = Guid.NewGuid();
        int hr = volume.SetMute(muted, ref context);
        Marshal.ThrowExceptionForHR(hr);
    }
}
'@ -Language CSharp

$managerType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$script:manager = $null
$script:managerAt = [DateTime]::MinValue
$script:managerRefreshMs = 4000
$script:endPinnedSince = $null
$script:endPinnedKey = ''
$script:lastTrackKey = ''
$script:coverVersion = ''
$script:coverMime = ''
$script:coverAttempts = 0

$commandFile = Join-Path $DataDir 'command.json'
$coverFile = Join-Path $DataDir 'cover.bin'
$coverTemp = Join-Path $DataDir 'cover.tmp'

Remove-Item -LiteralPath $commandFile -Force -ErrorAction SilentlyContinue
Remove-Item -LiteralPath $coverTemp -Force -ErrorAction SilentlyContinue

function Get-Manager([bool]$Force = $false) {
  # A long-lived session-manager proxy can keep returning cached session
  # objects under load, so the widget freezes on an old track. Re-request it
  # periodically (and immediately when a track looks pinned at its end).
  $expired = $false
  if ($null -eq $script:manager) {
    $expired = $true
  } elseif (([DateTime]::UtcNow - $script:managerAt).TotalMilliseconds -gt $script:managerRefreshMs) {
    $expired = $true
  }
  if ($Force -or $expired) {
    try {
      $fresh = Await ($managerType::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
      if ($null -ne $fresh) { $script:manager = $fresh }
    } catch {
      # Keep the previous manager until the next attempt.
    }
    $script:managerAt = [DateTime]::UtcNow
  }
  return $script:manager
}

function Get-ActiveSession {
  $manager = Get-Manager
  if ($null -eq $manager) { return $null }

  $sessions = @($manager.GetSessions())
  $best = $null
  $bestPlaying = $false
  $bestUpdated = [DateTime]::MinValue
  foreach ($session in $sessions) {
    $isPlaying = $false
    $updated = [DateTime]::MinValue
    try {
      $isPlaying = $session.GetPlaybackInfo().PlaybackStatus.ToString() -eq 'Playing'
    } catch { }
    try {
      $updated = [DateTime]$session.GetTimelineProperties().LastUpdatedTime
    } catch { }
    if ($isPlaying) {
      if (-not $bestPlaying -or $updated -gt $bestUpdated) {
        $best = $session
        $bestPlaying = $true
        $bestUpdated = $updated
      }
    } elseif (-not $bestPlaying -and ($null -eq $best -or $updated -gt $bestUpdated)) {
      $best = $session
      $bestUpdated = $updated
    }
  }
  if ($null -ne $best) { return $best }
  try { return $manager.GetCurrentSession() } catch { }
  return $null
}

function Get-ImageMime([byte[]]$Bytes) {
  if ($null -eq $Bytes -or $Bytes.Length -lt 4) { return 'image/jpeg' }
  if ($Bytes.Length -ge 8 -and $Bytes[0] -eq 0x89 -and $Bytes[1] -eq 0x50 -and $Bytes[2] -eq 0x4E -and $Bytes[3] -eq 0x47) { return 'image/png' }
  if ($Bytes[0] -eq 0xFF -and $Bytes[1] -eq 0xD8) { return 'image/jpeg' }
  if ($Bytes[0] -eq 0x47 -and $Bytes[1] -eq 0x49 -and $Bytes[2] -eq 0x46) { return 'image/gif' }
  if ($Bytes.Length -ge 12 -and $Bytes[0] -eq 0x52 -and $Bytes[1] -eq 0x49 -and $Bytes[2] -eq 0x46 -and $Bytes[3] -eq 0x46 -and $Bytes[8] -eq 0x57 -and $Bytes[9] -eq 0x45 -and $Bytes[10] -eq 0x42 -and $Bytes[11] -eq 0x50) { return 'image/webp' }
  if ($Bytes[0] -eq 0x42 -and $Bytes[1] -eq 0x4D) { return 'image/bmp' }
  return 'image/jpeg'
}

function Update-Cover($Properties, [string]$TrackKey) {
  if ($TrackKey -eq $script:lastTrackKey -and ($script:coverVersion -ne '' -or $script:coverAttempts -ge 3)) {
    return
  }
  if ($TrackKey -ne $script:lastTrackKey) {
    $script:lastTrackKey = $TrackKey
    $script:coverAttempts = 0
  }
  $script:coverAttempts++

  $thumbnail = $null
  try { $thumbnail = $Properties.Thumbnail } catch { }
  if ($null -eq $thumbnail) {
    if ($script:coverAttempts -ge 3) {
      $script:coverVersion = ''
      $script:coverMime = ''
      Remove-Item -LiteralPath $coverFile -Force -ErrorAction SilentlyContinue
    }
    return
  }

  $stream = $null
  $reader = $null
  try {
    $stream = Await ($thumbnail.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
    $size = [uint32]$stream.Size
    if ($size -le 0 -or $size -gt 16777216) { throw 'invalid thumbnail size' }
    $reader = [Windows.Storage.Streams.DataReader]::new($stream)
    $loaded = [uint32](Await ($reader.LoadAsync($size)) ([uint32]))
    if ($loaded -le 0) { throw 'empty thumbnail' }
    $bytes = New-Object byte[] $loaded
    $reader.ReadBytes($bytes)

    [IO.File]::WriteAllBytes($coverTemp, $bytes)
    Move-Item -LiteralPath $coverTemp -Destination $coverFile -Force
    $script:coverVersion = [BitConverter]::ToString(
      [Security.Cryptography.MD5]::Create().ComputeHash($bytes)
    ).Replace('-', '').Substring(0, 12).ToLowerInvariant()
    $script:coverMime = Get-ImageMime $bytes
  } catch {
    [Console]::Error.WriteLine('cover: ' + $_.Exception.Message)
    if ($script:coverAttempts -ge 3) {
      $script:coverVersion = ''
      $script:coverMime = ''
      Remove-Item -LiteralPath $coverFile -Force -ErrorAction SilentlyContinue
    }
  } finally {
    if ($null -ne $reader) { try { $reader.Dispose() } catch { } }
    if ($null -ne $stream) { try { $stream.Dispose() } catch { } }
  }
}

function Read-Volume {
  $level = 0.5
  $muted = $false
  try { $level = [AudioEndpoint]::GetVolume() } catch { }
  try { $muted = [AudioEndpoint]::GetMute() } catch { }
  return @([double]$level, [bool]$muted)
}

function Get-State {
  $volumeInfo = Read-Volume
  $volume = [Math]::Round($volumeInfo[0], 4)
  $muted = $volumeInfo[1]

  $session = $null
  try { $session = Get-ActiveSession } catch { }

  if ($null -eq $session) {
    return [ordered]@{
      ok            = $true
      hasSession    = $false
      playing       = $false
      status        = 'none'
      title         = ''
      artist        = ''
      album         = ''
      position      = 0
      duration      = 0
      canSeek       = $false
      canPrev       = $false
      canNext       = $false
      canToggle     = $false
      volume        = $volume
      muted         = $muted
      coverVersion  = ''
      coverMime     = ''
      appName       = ''
      helperPid     = $PID
      updatedAt     = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    }
  }

  $properties = Await ($session.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
  $playback = $session.GetPlaybackInfo()
  $timeline = $session.GetTimelineProperties()

  $title = ([string]$properties.Title).Trim()
  $artist = ([string]$properties.Artist).Trim()
  $album = ([string]$properties.AlbumTitle).Trim()
  $appName = ([string]$session.SourceAppUserModelId).Trim()
  $status = $playback.PlaybackStatus.ToString()
  $playing = $status -eq 'Playing'

  $start = 0.0
  $end = 0.0
  $position = 0.0
  try {
    $start = $timeline.StartTime.TotalSeconds
    $end = $timeline.EndTime.TotalSeconds
    $position = $timeline.Position.TotalSeconds - $start
    if ($playing) {
      $updated = [DateTimeOffset]$timeline.LastUpdatedTime
      $elapsed = ([DateTimeOffset]::Now - $updated).TotalSeconds
      if ($elapsed -gt 0 -and $elapsed -lt 5) { $position += $elapsed }
    }
  } catch { }

  $duration = [Math]::Max(0.0, $end - $start)
  $position = [Math]::Max(0.0, $position)
  if ($duration -gt 0) { $position = [Math]::Min($position, $duration) }

  $trackKey = $appName + '|' + $title + '|' + $artist + '|' + $album
  if ($playing -and $duration -gt 0 -and $position -ge ($duration - 0.15)) {
    if ($script:endPinnedKey -ne $trackKey) {
      $script:endPinnedKey = $trackKey
      $script:endPinnedSince = [DateTime]::UtcNow
    } elseif ($null -ne $script:endPinnedSince -and ([DateTime]::UtcNow - $script:endPinnedSince).TotalMilliseconds -gt 1500) {
      # The session still claims to play but sits pinned at the end of the
      # track: its proxy is stale. Drop it so the next poll gets a fresh one.
      Get-Manager $true | Out-Null
      $script:endPinnedSince = $null
      $script:endPinnedKey = ''
    }
  } else {
    $script:endPinnedSince = $null
    $script:endPinnedKey = ''
  }
  Update-Cover $properties $trackKey

  $controls = $playback.Controls
  $canPlay = $false
  $canPause = $false
  $canPrev = $false
  $canNext = $false
  $canSeek = $false
  try {
    $canPlay = [bool]$controls.IsPlayEnabled
    $canPause = [bool]$controls.IsPauseEnabled
    $canPrev = [bool]$controls.IsPreviousEnabled
    $canNext = [bool]$controls.IsNextEnabled
    $canSeek = [bool]$controls.IsPlaybackPositionEnabled
  } catch { }

  return [ordered]@{
    ok            = $true
    hasSession    = $true
    playing       = $playing
    status        = $status
    title         = $title
    artist        = $artist
    album         = $album
    position      = [Math]::Round($position, 3)
    duration      = [Math]::Round($duration, 3)
    canSeek       = $canSeek
    canPrev       = $canPrev
    canNext       = $canNext
    canToggle     = ($canPlay -or $canPause)
    volume        = $volume
    muted         = $muted
    coverVersion  = $script:coverVersion
    coverMime     = $script:coverMime
    appName       = $appName
    helperPid     = $PID
    updatedAt     = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
  }
}

function Invoke-Command($Command) {
  $action = [string]$Command.action

  if ($action -eq 'volume') {
    $level = [double]$Command.value
    if ($level -lt 0) { $level = 0 }
    if ($level -gt 1) { $level = 1 }
    [AudioEndpoint]::SetVolume([float]$level)
    return
  }

  if ($action -eq 'mute') {
    $muted = [AudioEndpoint]::GetMute()
    [AudioEndpoint]::SetMute(-not $muted)
    return
  }

  $session = Get-ActiveSession
  if ($null -eq $session) { return }

  switch ($action) {
    'prev' { Await ($session.TrySkipPreviousAsync()) ([bool]) | Out-Null }
    'next' { Await ($session.TrySkipNextAsync()) ([bool]) | Out-Null }
    'toggle' { Await ($session.TryTogglePlayPauseAsync()) ([bool]) | Out-Null }
    'seek' {
      $seconds = [double]$Command.value
      if ($seconds -lt 0) { $seconds = 0 }
      $ticks = [long]($seconds * 10000000)
      Await ($session.TryChangePlaybackPositionAsync($ticks)) ([bool]) | Out-Null
    }
  }
}

$lastSeq = 0
$loopCount = 0

while ($true) {
  $loopCount++
  if ($ParentPid -gt 0 -and ($loopCount % 25) -eq 0 -and $null -eq (Get-Process -Id $ParentPid -ErrorAction SilentlyContinue)) { break }

  if (Test-Path -LiteralPath $commandFile) {
    $raw = $null
    try { $raw = Get-Content -LiteralPath $commandFile -Raw -Encoding UTF8 } catch { }
    if (-not [string]::IsNullOrWhiteSpace($raw)) {
      $command = $null
      try { $command = $raw | ConvertFrom-Json } catch { }
      if ($null -ne $command -and [int]$command.seq -ne $lastSeq) {
        $lastSeq = [int]$command.seq
        try { Invoke-Command $command } catch {
          [Console]::Error.WriteLine('command: ' + $_.Exception.Message)
        }
      }
    }
  }

  try {
    $state = Get-State
  } catch {
    $volumeInfo = Read-Volume
    $state = [ordered]@{
      ok           = $true
      hasSession   = $false
      playing      = $false
      status       = 'error'
      title        = ''
      artist       = ''
      album        = ''
      position     = 0
      duration     = 0
      canSeek      = $false
      canPrev      = $false
      canNext      = $false
      canToggle    = $false
      volume       = [Math]::Round($volumeInfo[0], 4)
      muted        = $volumeInfo[1]
      coverVersion = ''
      coverMime    = ''
      appName      = ''
      helperPid    = $PID
      updatedAt    = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
      error        = $_.Exception.Message
    }
  }

  [Console]::Out.WriteLine(($state | ConvertTo-Json -Compress -Depth 4))
  [Console]::Out.Flush()
  Start-Sleep -Milliseconds 220
}
