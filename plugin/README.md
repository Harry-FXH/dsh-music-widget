# System music widget

A transparent music control strip docked at the bottom of the Harness sidebar. It follows the installed `dsh-music-panel` player when it has a loaded track, and otherwise mirrors the Windows system media session. A SYS / DSH switch chooses the source; the speaker button's right-click chooses which volume the upper line edits.

## Controls

- Artwork, title and artist from the active player. Text is white with a fine dark outline for legibility on the wallpaper.
- Previous, play/pause and next; artwork and controls are sized for a customizable sidebar.
- `SYS` / `DSH` segmented switch on the right: SYS follows the Windows system media session, DSH follows `dsh-music-panel`, and the selected side is highlighted.
- Click the artwork to open `dsh-music-panel`'s now-playing / lyrics page. Right-click the artwork to open the music panel home page. If its panel page is not open yet, the widget opens the sidebar music page first.
- The upper white line is volume; its unfilled right side is light gray. Left-click the speaker to mute/unmute. Right-click it to toggle the volume target between system and plugin (available while `dsh-music-panel` has a track). The current volume value (`0`–`100`) is shown at the far right.
- The lower white line is playback progress and is seekable; the unplayed portion is light gray. Elapsed and total time sit in the gap between the volume and progress lines.
- When `dsh-music-panel` reports a chorus timestamp for an online track, a small DSH-blue triangle marks the chorus start below the progress line. Local tracks and tracks without chorus data show no marker.
- Click the total time to switch it to remaining time (`-MM:SS`); click again to return to total duration.
- Between the two times is a seek-nudge control: `← 5 10 30 →`. Pick 5, 10 or 30 seconds (the selected value gets a light background), then use the arrows to step backward or forward by that many seconds.
- Long titles and artist names scroll slowly to the end, hold for 3 seconds, then scroll back. Click the text to replay.
- The gear button to the right of **Next** opens Settings. It holds About/version, left-right click inversion, the startup page, whether the trailing time starts as total or remaining, the floating window, the usage guide and a feedback link.
- **Show floating window** opens a separate compact player in a Microsoft Edge app window. It is independent of the DSH window, can be moved to another monitor, and keeps working when the DSH window is behind another app. It mirrors the current source and sends its controls back to the widget (the main DSH window must remain running).
- On first install a short guide explains the controls, `dsh-music-panel` support and the feedback link. It can be reopened from Settings.

The widget is inserted into the sidebar footer above the balance/account rows. It reserves its own height, so the workspace list ends above it and keeps its scrollbar instead of being covered. It hides automatically when the sidebar is collapsed to the icon rail.

There is no panel, card or tinted background. Only artwork, text, controls and the two lines are drawn.

## Player priority

1. `dsh-music-panel`, when it has a current queue item. The widget uses its live player state, cover, queue controls, seek and player volume.
2. The Windows system media session, for any other player. Volume is the default output device's master volume.
3. If neither has a track, the strip stays available for system volume and shows an idle hint.

`dsh-music-panel` is optional; the widget falls back cleanly when it is absent or has no track.

## Requirements

- Windows 10/11.
- A player that publishes a Windows system media session. Most browsers, modern desktop players and UWP apps do.
- Windows PowerShell 5.1, used by the local media helper for the system-session fallback. The first connection may take a second or two.
- System-mode volume is the default output device's master volume, not per-application volume.
- Microsoft Edge for the detached floating window. Without Edge it falls back to opening the compact player in the default browser tab.

## Privacy

Everything stays local except the panel's own online metadata and artwork, which the panel already uses. System-session metadata comes from Windows; artwork is cached in `%LOCALAPPDATA%\dsh-music-widget`. The floating window talks only to the local DSH server over a per-session token. Panel artwork is loaded from the panel's own local or provider URL.
