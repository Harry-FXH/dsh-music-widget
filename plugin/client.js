window.__ModuleLoader__.load({
  id: '@local/dsh-music-widget',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement

    const NS = 'dsh-music-widget'
    const STATE_URL = '/music-widget/state'
    const COVER_URL = '/music-widget/cover'
    const COMMAND_URL = '/music-widget/command'
    const POSITION_KEY = 'dsh-music-widget.position.v3'
    const MODE_KEY = 'dsh-music-widget.mode.v1'
    const PANEL_PLAYER_KEY = '__dshMusicPlayer'
    const PANEL_POLL_MS = 320
    const EDGE = 8

    const dictionaries = {
      zh: {
        previous: '上一个',
        play: '播放',
        pause: '暂停',
        next: '下一个',
        mute: '静音',
        unmute: '取消静音',
        volume: '音量',
        progress: '播放进度',
        dragHint: '按住封面或曲目信息可移动浮窗',
        idleTitle: '未在播放',
        idleHint: '在任意播放器中开始播放',
        connectingTitle: '正在连接系统音乐…',
        connectingHint: '首次连接需要一两秒',
        offlineTitle: '音乐服务未连接',
        offlineHint: '请重启 Harness 后再试',
        unknownTitle: '未知曲目',
        unknownArtist: '未知艺术家',
        commandFailed: '操作未送达，请稍后再试',
        artwork: '专辑封面',
        openLyrics: '打开歌词页',
        openPanelHome: '打开音乐主页',
        lyricsUnavailable: '歌词页暂不可用',
        chorusMarker: '高潮起点',
        systemPlayer: '系统播放器',
        panelPlayer: '插件播放器',
        systemVolume: '系统音量',
        panelVolume: '插件音量',
        volumeTargetSystem: '音量：系统',
        volumeTargetPanel: '音量：插件',
        volumeSwitchedSystem: '音量调节：系统',
        volumeSwitchedPanel: '音量调节：插件',
        replayScroll: '点击重新滚动',
        showRemaining: '点击显示剩余时间',
        showTotal: '点击显示总时长',
        seekBack: '后退',
        seekForward: '前进',
        seconds: '秒',
        stepSeconds: '每次调整秒数',
      },
      en: {
        previous: 'Previous',
        play: 'Play',
        pause: 'Pause',
        next: 'Next',
        mute: 'Mute',
        unmute: 'Unmute',
        volume: 'Volume',
        progress: 'Playback progress',
        dragHint: 'Drag the artwork or track details to move the widget',
        idleTitle: 'Nothing playing',
        idleHint: 'Start playback in any music app',
        connectingTitle: 'Connecting to system media…',
        connectingHint: 'The first connection takes a moment',
        offlineTitle: 'Music service unavailable',
        offlineHint: 'Restart Harness and try again',
        unknownTitle: 'Unknown track',
        unknownArtist: 'Unknown artist',
        commandFailed: 'The command did not reach the player. Try again.',
        artwork: 'Album artwork',
        openLyrics: 'Open lyrics',
        openPanelHome: 'Open music home',
        lyricsUnavailable: 'Lyrics page is unavailable',
        chorusMarker: 'Chorus starts here',
        systemPlayer: 'System player',
        panelPlayer: 'Plugin player',
        systemVolume: 'System volume',
        panelVolume: 'Plugin volume',
        volumeTargetSystem: 'Volume: system',
        volumeTargetPanel: 'Volume: plugin',
        volumeSwitchedSystem: 'Volume target: system',
        volumeSwitchedPanel: 'Volume target: plugin',
        replayScroll: 'Click to replay scrolling',
        showRemaining: 'Click to show remaining time',
        showTotal: 'Click to show total time',
        seekBack: 'Back',
        seekForward: 'Forward',
        seconds: 'seconds',
        stepSeconds: 'Seconds per adjustment',
      },
    }

    const CSS = `
      .mw-sidebar-dock {
        position: relative;
        z-index: 1;
        flex: 0 0 auto;
        width: 100%;
        min-width: 0;
        padding-bottom: 12px;
      }
      .mw-sidebar-fixed-nav { overflow-y: hidden !important; }
      .mw-workspace-fill {
        display: flex !important;
        flex: 1 1 auto !important;
        flex-direction: column !important;
        height: auto !important;
        min-height: 0 !important;
        max-height: none !important;
      }
      .mw-sidebar-fixed-nav [data-sidebar-list-area] {
        overflow-y: auto !important;
        min-height: 0 !important;
      }
      .mw-root {
        position: fixed;
        z-index: 1300;
        width: 304px;
        max-width: calc(100vw - 20px);
        padding: 0;
        color: #f7f8fc;
        font-family: "Microsoft YaHei UI", "Microsoft YaHei", "Segoe UI", system-ui, sans-serif;
        pointer-events: none;
        user-select: none;
        -webkit-user-select: none;
        box-sizing: border-box;
      }
      .mw-root.is-docked {
        position: relative;
        left: auto;
        top: auto;
        right: auto;
        bottom: auto;
        z-index: auto;
        width: 100%;
        max-width: none;
        padding: 0 8px 2px;
      }
      .mw-root.is-docked .mw-main { gap: 10px; cursor: default; }
      .mw-root.is-docked .mw-cover {
        width: 70px;
        height: 70px;
        flex-basis: 70px;
        border-radius: 8px;
      }
      .mw-root.is-docked .mw-title { font-size: 13.5px; line-height: 1.3; }
      .mw-root.is-docked .mw-artist { margin-top: 2px; font-size: 11.5px; line-height: 1.32; }
      .mw-root.is-docked .mw-controls { margin-top: 4px; }
      .mw-root.is-docked .mw-button { width: 26px; height: 26px; }
      .mw-root.is-docked .mw-button.mw-play { width: 31px; height: 31px; }
      .mw-root.is-docked .mw-button.mw-mute { width: 16px; height: 16px; flex-basis: 16px; }
      .mw-root.is-docked .mw-volume { height: 16px; margin-top: 7px; gap: 5px; }
      .mw-root.is-docked .mw-progress { height: 16px; margin-top: 0; }
      .mw-root.is-docked .mw-slider { height: 16px; }
      .mw-root.is-docked .mw-times { margin: 7px 1px 5px; font-size: 9.5px; }
      .mw-root.is-docked .mw-notice { bottom: calc(100% + 2px); padding: 0 8px; }
      .mw-root *, .mw-root *::before, .mw-root *::after { box-sizing: border-box; }
      .mw-main {
        display: flex;
        align-items: center;
        gap: 11px;
        min-width: 0;
        pointer-events: auto;
        cursor: grab;
        touch-action: none;
      }
      .mw-root.is-dragging .mw-main { cursor: grabbing; }
      .mw-cover {
        position: relative;
        width: 70px;
        height: 70px;
        flex: 0 0 70px;
        margin: 0;
        padding: 0;
        overflow: hidden;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.8);
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.2), inset 0 0 0 1px rgba(0, 0, 0, 0.08);
        background: transparent;
        cursor: pointer;
        -webkit-appearance: none;
        appearance: none;
      }
      .mw-cover:focus-visible {
        outline: 2px solid rgba(255, 255, 255, 0.98);
        outline-offset: 2px;
      }
      .mw-cover img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        -webkit-user-drag: none;
      }
      .mw-cover-fallback {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        color: rgba(255, 255, 255, 0.95);
        filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.7));
      }
      .mw-info { flex: 1 1 auto; min-width: 0; }
      .mw-title,
      .mw-artist,
      .mw-time,
      .mw-notice {
        text-shadow:
          -1px -1px 0 rgba(0, 0, 0, 0.62),
           1px -1px 0 rgba(0, 0, 0, 0.62),
          -1px  1px 0 rgba(0, 0, 0, 0.62),
           1px  1px 0 rgba(0, 0, 0, 0.62),
           0 2px 4px rgba(0, 0, 0, 0.5);
      }
      .mw-marquee {
        display: block;
        width: 100%;
        overflow: hidden;
        white-space: nowrap;
      }
      .mw-marquee-track {
        display: inline-block;
        min-width: max-content;
        white-space: nowrap;
        will-change: transform;
      }
      .mw-marquee.is-scrollable { cursor: pointer; }
      .mw-marquee.is-scrollable:focus-visible {
        outline: 2px solid rgba(255, 255, 255, 0.98);
        outline-offset: 1px;
        border-radius: 2px;
      }
      .mw-title {
        color: #ffffff;
        font-size: 14.5px;
        font-weight: 700;
        line-height: 1.32;
      }
      .mw-artist {
        margin-top: 2px;
        color: rgba(255, 255, 255, 0.9);
        font-size: 12px;
        font-weight: 500;
        line-height: 1.35;
      }
      .mw-controls {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 3px 1px;
        margin-top: 5px;
        margin-left: -4px;
      }
      .mw-mode {
        display: inline-flex;
        flex: 0 0 auto;
        align-items: center;
        gap: 2px;
        width: max-content;
        margin-left: auto;
        padding: 1px;
        border-radius: 999px;
        background: rgba(9, 10, 14, 0.22);
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.28);
      }
      .mw-mode-btn {
        display: inline-flex;
        flex: 0 0 auto;
        align-items: center;
        justify-content: center;
        min-width: 0;
        margin: 0;
        padding: 2px 5px;
        border: 0;
        border-radius: 999px;
        background: transparent;
        color: #ffffff;
        font: 700 8.5px/1.1 "Microsoft YaHei UI", "Microsoft YaHei", "Segoe UI", system-ui, sans-serif;
        letter-spacing: 0.02em;
        cursor: pointer;
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.75);
        -webkit-appearance: none;
        appearance: none;
        transition: background-color 120ms ease, color 120ms ease, opacity 120ms ease;
      }
      .mw-mode-btn:hover:not(:disabled) { background: rgba(255, 255, 255, 0.16); }
      .mw-mode-btn.is-active {
        background: #ffffff;
        color: #17181d;
        text-shadow: none;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.32);
      }
      .mw-mode-btn:disabled { cursor: default; opacity: 0.35; }
      .mw-mode-btn:focus-visible {
        outline: 2px solid rgba(255, 255, 255, 0.98);
        outline-offset: 1px;
      }
      .mw-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 26px;
        height: 26px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 999px;
        background: transparent;
        color: #ffffff;
        cursor: pointer;
        -webkit-appearance: none;
        appearance: none;
        filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.68));
        transition: background-color 120ms ease, transform 120ms ease, opacity 120ms ease;
      }
      .mw-button:hover:not(:disabled) { background: rgba(255, 255, 255, 0.18); }
      .mw-button:active:not(:disabled) { transform: scale(0.94); }
      .mw-button:focus-visible {
        outline: 2px solid rgba(255, 255, 255, 0.98);
        outline-offset: 1px;
        background: rgba(255, 255, 255, 0.16);
      }
      .mw-button:disabled { cursor: default; opacity: 0.3; }
      .mw-button.mw-play { width: 31px; height: 31px; }
      .mw-button.mw-mute { width: 16px; height: 16px; flex: 0 0 16px; }
      .mw-button.mw-mute:disabled { opacity: 0.22; }
      .mw-button svg { display: block; pointer-events: none; }
      .mw-volume,
      .mw-progress {
        position: relative;
        display: flex;
        align-items: center;
        width: 100%;
        pointer-events: auto;
      }
      .mw-volume { gap: 6px; height: 16px; margin-top: 7px; }
      .mw-progress-wrap {
        position: relative;
        display: block;
        width: 100%;
        padding-bottom: 8px;
        pointer-events: none;
      }
      .mw-progress { display: block; height: 16px; margin-top: 0; pointer-events: auto; }
      .mw-chorus {
        position: absolute;
        top: 10px;
        display: grid;
        place-items: center;
        width: 16px;
        height: 12px;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        transform: translateX(-50%);
        cursor: pointer;
        pointer-events: auto;
        -webkit-appearance: none;
        appearance: none;
      }
      .mw-chorus::before {
        content: "";
        width: 0;
        height: 0;
        border-left: 5px solid transparent;
        border-right: 5px solid transparent;
        border-bottom: 7px solid var(--dsw-alias-state-business-primary, #4176E6);
        filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.4));
      }
      .mw-chorus:hover::before { border-bottom-color: #9db8ff; }
      .mw-chorus:disabled { cursor: default; opacity: 0.7; }
      .mw-chorus:focus-visible { outline: 2px solid rgba(255, 255, 255, 0.95); outline-offset: 1px; border-radius: 2px; }
      .mw-slider {
        position: relative;
        display: flex;
        align-items: center;
        flex: 1 1 auto;
        width: 100%;
        height: 16px;
        min-width: 0;
        cursor: pointer;
        touch-action: none;
      }
      .mw-slider:focus-within { outline: 2px solid rgba(255, 255, 255, 0.95); outline-offset: 3px; border-radius: 3px; }
      .mw-track {
        position: absolute;
        left: 0;
        right: 0;
        height: 4px;
        overflow: hidden;
        border-radius: 2px;
        background: rgba(206, 209, 218, 0.9);
        box-shadow:
          0 0 0 0.75px rgba(0, 0, 0, 0.32),
          0 1px 3px rgba(0, 0, 0, 0.32);
      }
      .mw-fill {
        height: 100%;
        border-radius: 2px;
        background: #ffffff;
      }
      .mw-thumb {
        position: absolute;
        top: 50%;
        width: 9px;
        height: 9px;
        border: 1.5px solid rgba(255, 255, 255, 0.98);
        border-radius: 999px;
        background: #ffffff;
        box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.32), 0 1px 3px rgba(0, 0, 0, 0.42);
        opacity: 0;
        transform: translate(-50%, -50%);
        transition: opacity 120ms ease;
        pointer-events: none;
      }
      .mw-slider:hover .mw-thumb,
      .mw-slider:focus-within .mw-thumb { opacity: 1; }
      .mw-range {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 16px;
        margin: 0;
        padding: 0;
        opacity: 0;
        cursor: pointer;
        -webkit-appearance: none;
        appearance: none;
        background: transparent;
      }
      .mw-range:disabled { cursor: default; }
      .mw-range::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 18px; }
      .mw-range::-moz-range-thumb { width: 18px; height: 18px; border: 0; background: transparent; }
      .mw-times {
        display: flex;
        align-items: center;
        justify-content: flex-start;
        gap: 6px;
        margin: 7px 1px 5px;
        pointer-events: auto;
        color: rgba(255, 255, 255, 0.86);
        font-size: 9.5px;
        font-weight: 600;
        line-height: 1.2;
        font-variant-numeric: tabular-nums;
        letter-spacing: 0.02em;
      }
      .mw-time {
        flex: 0 0 auto;
        min-width: 26px;
        white-space: nowrap;
      }
      .mw-time.is-total { text-align: right; }
      .mw-time-btn {
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        letter-spacing: inherit;
        font-variant-numeric: inherit;
        text-align: right;
        cursor: pointer;
        white-space: nowrap;
      }
      .mw-time-btn:hover { color: #fff; }
      .mw-adjust {
        flex: 1 1 auto;
        min-width: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 2px;
        padding: 0 3px;
        border-left: 1px solid rgba(255, 255, 255, 0.5);
        border-right: 1px solid rgba(255, 255, 255, 0.5);
      }
      .mw-adjust-btn {
        flex: 0 0 auto;
        width: 14px;
        height: 16px;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: #fff;
        display: grid;
        place-items: center;
        font: inherit;
        font-size: 12px;
        line-height: 1;
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.78), 0 0 1px rgba(0, 0, 0, 0.8);
        cursor: pointer;
      }
      .mw-adjust-btn:disabled { opacity: 0.35; cursor: default; }
      .mw-step {
        flex: 0 0 auto;
        min-width: 17px;
        height: 14px;
        margin: 0;
        padding: 0 2px;
        border: 1px solid transparent;
        border-radius: 3px;
        background: transparent;
        color: rgba(255, 255, 255, 0.88);
        font: inherit;
        font-size: 8.5px;
        font-weight: 700;
        line-height: 1;
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.78), 0 0 1px rgba(0, 0, 0, 0.8);
        cursor: pointer;
      }
      .mw-step:hover { color: #fff; }
      .mw-step.is-active {
        background: rgba(255, 255, 255, 0.92);
        border-color: rgba(0, 0, 0, 0.3);
        color: #111216;
        text-shadow: none;
      }
      .mw-notice {
        position: absolute;
        left: 0;
        bottom: calc(100% + 7px);
        max-width: 100%;
        padding: 0;
        color: #ffe3e3;
        background: transparent;
        font-size: 11px;
        font-weight: 600;
        line-height: 1.4;
        pointer-events: none;
      }
      @media (prefers-reduced-motion: reduce) {
        .mw-button, .mw-thumb { transition: none; }
      }
    `

    function clampPosition(position, width, height) {
      const maxX = Math.max(EDGE, window.innerWidth - width - EDGE)
      const maxY = Math.max(EDGE, window.innerHeight - height - EDGE)
      return {
        x: Math.min(Math.max(EDGE, position.x), maxX),
        y: Math.min(Math.max(EDGE, position.y), maxY),
      }
    }

    function readPosition() {
      try {
        const raw = window.localStorage.getItem(POSITION_KEY)
        if (raw === null) return null
        const value = JSON.parse(raw)
        if (!Number.isFinite(value?.x) || !Number.isFinite(value?.y)) return null
        return { x: value.x, y: value.y }
      } catch {
        return null
      }
    }

    function savePosition(position) {
      try {
        window.localStorage.setItem(POSITION_KEY, JSON.stringify(position))
      } catch {
        // A disabled storage backend should not break moving the widget.
      }
    }

    function readModePreference() {
      try {
        const value = window.localStorage.getItem(MODE_KEY)
        return value === 'sys' || value === 'dsh' ? value : 'auto'
      } catch {
        return 'auto'
      }
    }

    function saveModePreference(mode) {
      try {
        window.localStorage.setItem(MODE_KEY, mode)
      } catch {
        // Persisting the preference is optional.
      }
    }

    function formatTime(value) {
      const seconds = Number.isFinite(value) && value > 0 ? Math.floor(value) : 0
      const hours = Math.floor(seconds / 3600)
      const minutes = Math.floor((seconds % 3600) / 60)
      const rest = seconds % 60
      if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
      return `${minutes}:${String(rest).padStart(2, '0')}`
    }

    /** Resolve the cover exposed by dsh-music-panel for its current queue item. */
    function panelCoverUrl(track) {
      const direct = typeof track.coverUrl === 'string' ? track.coverUrl.trim() : ''
      if (direct !== '') {
        if (/^(?:[a-z]+:)?\/\//i.test(direct) || direct.startsWith('data:') || direct.startsWith('blob:')) return direct
        return direct.startsWith('/') ? direct : `/${direct}`
      }
      const path = typeof track.path === 'string' ? track.path : ''
      const isWindowsDrive = /^[a-z]:[\\/]/i.test(path)
      const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(path)
      if (track.hasCover === true && path !== '' && (isWindowsDrive || !hasScheme)) {
        return `/music/cover?path=${encodeURIComponent(path)}`
      }
      return null
    }

    /**
     * Read dsh-music-panel's live player engine. It lives in the same window as
     * this overlay, so no host route or cross-plugin HTTP call is needed.
     */
    function readPanelState(engine) {
      if (engine === null || typeof engine !== 'object' || typeof engine.getSnapshot !== 'function') return null
      let snapshot
      try {
        snapshot = engine.getSnapshot()
      } catch {
        return null
      }
      if (snapshot === null || typeof snapshot !== 'object' || !Array.isArray(snapshot.queue)) return null
      const index = Number(snapshot.index)
      if (!Number.isInteger(index) || index < 0 || index >= snapshot.queue.length) return null
      const track = snapshot.queue[index]
      if (track === null || typeof track !== 'object') return null

      const duration = Math.max(0, Number(snapshot.duration) || Number(track.durationSec) || 0)
      const rawPosition = Math.max(0, Number(snapshot.currentTime) || 0)
      const position = duration > 0 ? Math.min(duration, rawPosition) : rawPosition
      const rawVolume = Number(snapshot.volume)
      const now = Date.now()

      return {
        ok: true,
        source: 'panel',
        state: {
          hasSession: true,
          playing: snapshot.playing === true,
          title: typeof track.title === 'string' ? track.title : '',
          artist: typeof track.artist === 'string'
            ? track.artist
            : (typeof track.albumArtist === 'string' ? track.albumArtist : ''),
          album: typeof track.album === 'string' ? track.album : '',
          position,
          duration,
          canSeek: duration > 0,
          canPrev: snapshot.queue.length > 0,
          canNext: snapshot.queue.length > 0,
          canToggle: true,
          volume: Number.isFinite(rawVolume) ? Math.min(1, Math.max(0, rawVolume)) : 0,
          muted: snapshot.muted === true,
          coverUrl: panelCoverUrl(track),
          coverVersion: `${String(track.path || track.id || track.title || '')}|${String(track.album || '')}`,
          onlineProvider: typeof track.onlineProvider === 'string' ? track.onlineProvider : '',
          onlineId: track.onlineId === undefined || track.onlineId === null ? '' : String(track.onlineId),
          appName: 'dsh-music-panel',
          source: 'panel',
          updatedAt: now,
        },
      }
    }

    const chorusStartCache = new Map()

    /** Fetch the earliest chorus start that dsh-music-panel exposes for a track. */
    function useChorusStart(provider, id) {
      const key = provider !== '' && id !== '' ? `${provider}:${id}` : ''
      const [start, setStart] = React.useState(() => (
        key !== '' && chorusStartCache.has(key) ? chorusStartCache.get(key) : null
      ))

      React.useEffect(() => {
        if (key === '') {
          setStart(null)
          return undefined
        }
        if (chorusStartCache.has(key)) {
          setStart(chorusStartCache.get(key))
          return undefined
        }
        let alive = true
        const controller = new AbortController()
        fetch(`/music/online/chorus?provider=${encodeURIComponent(provider)}&id=${encodeURIComponent(id)}`, {
          cache: 'no-store',
          headers: { accept: 'application/json' },
          signal: controller.signal,
        })
          .then((response) => response.ok ? response.json() : null)
          .then((body) => {
            const ranges = Array.isArray(body?.chorus) ? body.chorus : []
            let earliest = null
            ranges.forEach((range) => {
              const at = Number(range?.startTime !== undefined ? range.startTime : range?.start)
              if (Number.isFinite(at) && at >= 0 && (earliest === null || at < earliest)) earliest = at
            })
            chorusStartCache.set(key, earliest)
            if (alive) setStart(earliest)
          })
          .catch(() => {
            if (alive) setStart(null)
          })
        return () => {
          alive = false
          controller.abort()
        }
      }, [key, provider, id])

      return start
    }

    function useTranslation(ctx) {
      const [, force] = React.useState(0)
      React.useEffect(() => {
        const dispose = ctx.locale.subscribe(() => force((value) => value + 1))
        return typeof dispose === 'function' ? dispose : undefined
      }, [ctx])
      return ctx.locale.bind(NS)
    }

    function Svg({ size = 18, viewBox = '0 0 24 24', children, ...rest }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox,
        fill: 'none',
        xmlns: 'http://www.w3.org/2000/svg',
        'aria-hidden': 'true',
        focusable: 'false',
        ...rest,
      }, children)
    }

    function PreviousIcon() {
      return h(Svg, null,
        h('path', { d: 'M5.4 5.6a1 1 0 0 1 2 0v12.8a1 1 0 0 1-2 0V5.6Zm13 0.35v12.1a1 1 0 0 1-1.55.83l-8.3-6.05a1 1 0 0 1 0-1.66l8.3-6.05a1 1 0 0 1 1.55.83Z', fill: 'currentColor' }),
      )
    }

    function NextIcon() {
      return h(Svg, null,
        h('path', { d: 'M18.6 5.6a1 1 0 0 0-2 0v12.8a1 1 0 0 0 2 0V5.6Zm-13 0.35v12.1a1 1 0 0 0 1.55.83l8.3-6.05a1 1 0 0 0 0-1.66l-8.3-6.05a1 1 0 0 0-1.55.83Z', fill: 'currentColor' }),
      )
    }

    function PlayIcon() {
      return h(Svg, { size: 20 },
        h('path', { d: 'M8 5.4v13.2a1 1 0 0 0 1.54.84l10.1-6.6a1 1 0 0 0 0-1.68L9.54 4.56A1 1 0 0 0 8 5.4Z', fill: 'currentColor' }),
      )
    }

    function PauseIcon() {
      return h(Svg, { size: 20 },
        h('rect', { x: '7', y: '5', width: '3.6', height: '14', rx: '1', fill: 'currentColor' }),
        h('rect', { x: '13.4', y: '5', width: '3.6', height: '14', rx: '1', fill: 'currentColor' }),
      )
    }

    function SpeakerIcon({ muted }) {
      return h(Svg, { size: 16 },
        h('path', { d: 'M3.4 9.1h3.2l4.1-3.4v12.6l-4.1-3.4H3.4a1 1 0 0 1-1-1V10.1a1 1 0 0 1 1-1Z', fill: 'currentColor' }),
        muted
          ? h('path', { d: 'm16.2 8.4 5 5m0-5-5 5', stroke: 'currentColor', strokeWidth: '1.9', strokeLinecap: 'round' })
          : h(React.Fragment, null,
            h('path', { d: 'M15 8.5a5.2 5.2 0 0 1 0 7', stroke: 'currentColor', strokeWidth: '1.7', strokeLinecap: 'round' }),
            h('path', { d: 'M17.9 6.2a8.8 8.8 0 0 1 0 11.6', stroke: 'currentColor', strokeWidth: '1.7', strokeLinecap: 'round', opacity: '0.62' }),
          ),
      )
    }

    function CoverFallback() {
      return h('div', { className: 'mw-cover-fallback' },
        h(Svg, { size: 38, viewBox: '0 0 24 24' },
          h('path', { d: 'M9 18.2a2.7 2.7 0 1 1-1.6-2.47V5.8l9-2v9.9a2.7 2.7 0 1 1-1.6-2.47V6.7L9 8.1v10.1Z', fill: 'currentColor' }),
        ),
      )
    }

    function useMusicState() {
      const [payload, setPayload] = React.useState(null)
      const [panel, setPanel] = React.useState(null)
      const [mode, setModeState] = React.useState(() => readModePreference())
      const [requestError, setRequestError] = React.useState('')
      const [generation, setGeneration] = React.useState(0)

      React.useEffect(() => {
        let alive = true
        let timer = null
        let inFlight = false

        const tick = async () => {
          if (!alive || inFlight) return
          inFlight = true
          const controller = new AbortController()
          const abortTimer = setTimeout(() => controller.abort(), 3000)
          try {
            const response = await fetch(STATE_URL, {
              cache: 'no-store',
              headers: { accept: 'application/json' },
              signal: controller.signal,
            })
            const value = await response.json().catch(() => null)
            if (!alive) return
            if (!response.ok || value?.ok !== true) {
              setRequestError(value?.error?.message || `HTTP ${response.status}`)
            } else {
              setPayload(value)
              setRequestError('')
            }
          } catch (error) {
            if (!alive) return
            if (error instanceof DOMException && error.name === 'AbortError') {
              setRequestError('连接系统音乐超时。')
            } else {
              setRequestError(error instanceof Error ? error.message : String(error))
            }
          } finally {
            clearTimeout(abortTimer)
            inFlight = false
          }
          if (alive) {
            timer = setTimeout(tick, document.visibilityState === 'hidden' ? 1600 : 500)
          }
        }

        const wake = () => {
          if (document.visibilityState === 'visible') {
            if (timer !== null) clearTimeout(timer)
            void tick()
          }
        }

        void tick()
        document.addEventListener('visibilitychange', wake)
        return () => {
          alive = false
          clearTimeout(timer)
          document.removeEventListener('visibilitychange', wake)
        }
      }, [generation])

      // dsh-music-panel owns its own audio graph; sample its engine in-page so the
      // widget follows the exact track, position, seek target and player volume.
      React.useEffect(() => {
        let alive = true
        let timer = null

        const sample = () => {
          if (!alive) return
          const next = readPanelState(window[PANEL_PLAYER_KEY])
          setPanel((previous) => {
            if (next === null) return previous === null ? previous : null
            return next
          })
          timer = setTimeout(sample, document.visibilityState === 'hidden' ? 1000 : PANEL_POLL_MS)
        }

        const wake = () => {
          if (document.visibilityState !== 'visible') return
          if (timer !== null) clearTimeout(timer)
          sample()
        }

        sample()
        document.addEventListener('visibilitychange', wake)
        return () => {
          alive = false
          clearTimeout(timer)
          document.removeEventListener('visibilitychange', wake)
        }
      }, [])

      const commandPanel = (action, value) => {
        const engine = window[PANEL_PLAYER_KEY]
        if (engine === null || typeof engine !== 'object') return false
        try {
          if (action === 'prev' && typeof engine.prev === 'function') {
            engine.prev()
          } else if (action === 'next' && typeof engine.next === 'function') {
            engine.next()
          } else if (action === 'toggle' && typeof engine.toggle === 'function') {
            engine.toggle()
          } else if (action === 'seek' && typeof engine.seek === 'function') {
            engine.seek(Number(value))
          } else if (action === 'volume' && typeof engine.setVolume === 'function') {
            engine.setVolume(Number(value))
          } else if (action === 'mute' && typeof engine.setMuted === 'function') {
            const snapshot = typeof engine.getSnapshot === 'function' ? engine.getSnapshot() : null
            engine.setMuted(!(snapshot && snapshot.muted === true))
          } else {
            return false
          }
          const next = readPanelState(engine)
          if (next !== null) setPanel(next)
          return true
        } catch {
          return false
        }
      }

      const hostState = payload?.state ?? null
      const panelAvailable = panel !== null
      const systemPlaying = hostState?.playing === true
      let source = 'system'
      if (mode === 'dsh') {
        source = panelAvailable ? 'panel' : 'system'
      } else if (mode === 'auto') {
        source = panelAvailable && (panel.state.playing || !systemPlaying) ? 'panel' : 'system'
      }

      const chooseMode = (next) => {
        if (next !== 'sys' && next !== 'dsh') return
        setModeState(next)
        saveModePreference(next)
      }

      return {
        state: source === 'panel' ? panel.state : hostState,
        source,
        mode: source,
        preference: mode,
        panelAvailable,
        panelState: panel?.state ?? null,
        systemState: hostState,
        starting: source === 'system' && payload?.starting === true,
        stale: source === 'system' && payload?.stale === true,
        serverError: source === 'system' ? (payload?.error || '') : '',
        requestError: source === 'system' ? requestError : '',
        commandPanel,
        setMode: chooseMode,
        refresh: () => setGeneration((value) => value + 1),
      }
    }

    function MarqueeText({ text, className, replayLabel = '' }) {
      const wrapRef = React.useRef(null)
      const trackRef = React.useRef(null)
      const animationRef = React.useRef(null)
      const [scrollable, setScrollable] = React.useState(false)

      const start = React.useCallback(() => {
        const wrap = wrapRef.current
        const track = trackRef.current
        if (wrap === null || track === null) return
        const distance = track.scrollWidth - wrap.clientWidth
        if (distance <= 1) return
        if (animationRef.current !== null) {
          animationRef.current.cancel()
          animationRef.current = null
        }
        const travel = Math.max(6, distance / 20) * 1000
        const hold = 3000
        const total = travel * 2 + hold
        const arrive = travel / total
        const leave = (travel + hold) / total
        const animation = track.animate([
          { transform: 'translateX(0)', offset: 0 },
          { transform: `translateX(-${distance}px)`, offset: arrive },
          { transform: `translateX(-${distance}px)`, offset: leave },
          { transform: 'translateX(0)', offset: 1 },
        ], {
          duration: total,
          easing: 'linear',
          fill: 'forwards',
        })
        animationRef.current = animation
        animation.onfinish = () => {
          if (animationRef.current === animation) animationRef.current = null
        }
      }, [])

      React.useEffect(() => {
        const wrap = wrapRef.current
        const track = trackRef.current
        if (wrap === null || track === null) return undefined
        const measure = () => {
          if (animationRef.current !== null) {
            animationRef.current.cancel()
            animationRef.current = null
          }
          track.style.transform = ''
          const distance = track.scrollWidth - wrap.clientWidth
          const next = distance > 1
          setScrollable(next)
          if (next) {
            const frame = requestAnimationFrame(start)
            return () => cancelAnimationFrame(frame)
          }
          return undefined
        }
        let cancelMeasure = measure()
        const observer = new ResizeObserver(() => {
          if (cancelMeasure) cancelMeasure()
          cancelMeasure = measure()
        })
        observer.observe(wrap)
        observer.observe(track)
        return () => {
          if (cancelMeasure) cancelMeasure()
          observer.disconnect()
          if (animationRef.current !== null) {
            animationRef.current.cancel()
            animationRef.current = null
          }
        }
      }, [text, start])

      return h('div', {
        ref: wrapRef,
        className: `mw-marquee${scrollable ? ' is-scrollable' : ''}`,
        title: text,
        role: scrollable ? 'button' : undefined,
        tabIndex: scrollable ? 0 : undefined,
        'aria-label': scrollable ? (replayLabel !== '' ? `${text}，${replayLabel}` : text) : undefined,
        onClick: scrollable
          ? (event) => { event.stopPropagation(); start() }
          : undefined,
        onKeyDown: scrollable
          ? (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              event.stopPropagation()
              start()
            }
          }
          : undefined,
      },
        h('span', { ref: trackRef, className: `mw-marquee-track ${className}` }, text),
      )
    }

    function MusicWidget({ ctx, docked = false }) {
      const t = useTranslation(ctx)
      const music = useMusicState()
      const state = music.state
      const serverReady = state !== null
      const hasSession = state?.hasSession === true
      const playing = state?.playing === true
      const duration = Number(state?.duration) > 0 ? Number(state.duration) : 0
      const canPrev = state?.canPrev === true
      const canNext = state?.canNext === true
      const canToggle = state?.canToggle === true
      const canSeek = state?.canSeek === true && duration > 0
      const chorusStart = useChorusStart(
        music.source === 'panel' ? (state?.onlineProvider || '') : '',
        music.source === 'panel' ? (state?.onlineId || '') : '',
      )
      const chorusFraction = chorusStart !== null && duration > 0
        ? Number(chorusStart) / duration
        : null
      const showChorus = chorusFraction !== null
        && Number.isFinite(chorusFraction)
        && chorusFraction > 0.015
        && chorusFraction < 0.985
      const errorText = music.requestError || music.serverError || (state?.error ? String(state.error) : '')
      const offline = state === null && !music.starting
      const connecting = state === null && music.starting

      const [position, setPosition] = React.useState(() => readPosition())
      const [dragging, setDragging] = React.useState(false)
      const [coverFailed, setCoverFailed] = React.useState(false)
      const [volumeDraft, setVolumeDraft] = React.useState(null)
      const [muteDraft, setMuteDraft] = React.useState(null)
      const [volumeTarget, setVolumeTarget] = React.useState(null)
      const [seekDraft, setSeekDraft] = React.useState(null)
      const [clock, setClock] = React.useState(() => Date.now())
      const [notice, setNotice] = React.useState('')
      const [showRemaining, setShowRemaining] = React.useState(false)
      const [seekStep, setSeekStep] = React.useState(10)

      const activeVolumeTarget = volumeTarget === 'panel'
        ? (music.panelAvailable ? 'panel' : 'system')
        : (volumeTarget === 'system' ? 'system' : music.source)
      const volumeState = activeVolumeTarget === 'panel' ? music.panelState : music.systemState
      const volumeReady = volumeState !== null && typeof volumeState?.volume === 'number' && Number.isFinite(volumeState.volume)

      const rootRef = React.useRef(null)
      const dragRef = React.useRef(null)
      const positionRef = React.useRef(position)
      const seekRef = React.useRef(null)
      const volumeTimerRef = React.useRef(null)
      const volumeSentRef = React.useRef(0)
      const volumeDraftTimerRef = React.useRef(null)
      const draftClearTimerRef = React.useRef(null)
      const lyricsTimerRef = React.useRef(null)

      React.useEffect(() => {
        if (!playing || seekDraft !== null) return undefined
        const timer = setInterval(() => setClock(Date.now()), 100)
        return () => clearInterval(timer)
      }, [playing, seekDraft])

      React.useEffect(() => {
        setCoverFailed(false)
      }, [state?.coverVersion])

      React.useEffect(() => {
        setVolumeDraft(null)
        setMuteDraft(null)
      }, [activeVolumeTarget])

      React.useEffect(() => {
        const onResize = () => {
          const element = rootRef.current
          if (element === null || positionRef.current === null) return
          const rect = element.getBoundingClientRect()
          const next = clampPosition(positionRef.current, rect.width, rect.height)
          positionRef.current = next
          setPosition(next)
          savePosition(next)
        }
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
      }, [])

      React.useEffect(() => () => {
        if (volumeTimerRef.current !== null) clearTimeout(volumeTimerRef.current)
        if (volumeDraftTimerRef.current !== null) clearTimeout(volumeDraftTimerRef.current)
        if (draftClearTimerRef.current !== null) clearTimeout(draftClearTimerRef.current)
        if (lyricsTimerRef.current !== null) clearInterval(lyricsTimerRef.current)
      }, [])

      React.useEffect(() => {
        if (notice === '') return undefined
        const timer = setTimeout(() => setNotice(''), 4200)
        return () => clearTimeout(timer)
      }, [notice])

      React.useEffect(() => {
        if (seekDraft === null) return
        const actual = Number(state?.position)
        if (Number.isFinite(actual) && Math.abs(actual - seekDraft) < 1.1) {
          seekRef.current = null
          setSeekDraft(null)
        }
      }, [state?.position, seekDraft])

      const postCommand = async (action, value, refresh = true, target = music.source) => {
        if (target === 'panel') {
          if (!music.commandPanel(action, value)) {
            setNotice(t('commandFailed'))
            return false
          }
          if (refresh) {
            setTimeout(music.refresh, 60)
            setTimeout(music.refresh, 280)
          }
          return true
        }
        try {
          const response = await fetch(COMMAND_URL, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            cache: 'no-store',
            body: JSON.stringify(value === undefined ? { action } : { action, value }),
          })
          const payload = await response.json().catch(() => null)
          if (!response.ok || payload?.ok !== true) {
            throw new Error(payload?.error?.message || `HTTP ${response.status}`)
          }
          if (refresh) {
            setTimeout(music.refresh, 100)
            setTimeout(music.refresh, 380)
          }
          return true
        } catch {
          setNotice(t('commandFailed'))
          return false
        }
      }

      const beginDrag = (event) => {
        if (docked || event.button !== 0) return
        if (event.target instanceof Element && event.target.closest('button, input, a')) return
        const element = rootRef.current
        if (element === null) return
        const rect = element.getBoundingClientRect()
        dragRef.current = {
          dx: event.clientX - rect.left,
          dy: event.clientY - rect.top,
          width: rect.width,
          height: rect.height,
        }
        setDragging(true)
        try { event.currentTarget.setPointerCapture(event.pointerId) } catch { }
      }

      const moveDrag = (event) => {
        const drag = dragRef.current
        if (drag === null) return
        const next = clampPosition({
          x: event.clientX - drag.dx,
          y: event.clientY - drag.dy,
        }, drag.width, drag.height)
        positionRef.current = next
        setPosition(next)
      }

      const endDrag = (event) => {
        if (dragRef.current === null) return
        dragRef.current = null
        setDragging(false)
        try { event.currentTarget.releasePointerCapture(event.pointerId) } catch { }
        if (positionRef.current !== null) savePosition(positionRef.current)
      }

      const currentPosition = (() => {
        if (seekDraft !== null) return seekDraft
        if (!Number.isFinite(Number(state?.position))) return 0
        const base = Number(state.position)
        if (!playing || music.stale || !Number.isFinite(Number(state?.updatedAt))) return Math.max(0, base)
        const elapsed = Math.max(0, (clock - Number(state.updatedAt)) / 1000)
        const next = base + elapsed
        return Math.max(0, duration > 0 ? Math.min(duration, next) : next)
      })()

      const volume = volumeDraft !== null ? volumeDraft : (typeof volumeState?.volume === 'number' ? volumeState.volume : 0)
      const muted = muteDraft !== null ? muteDraft : volumeState?.muted === true

      const updateVolume = (next) => {
        const value = Math.min(1, Math.max(0, Number(next)))
        setVolumeDraft(value)
        if (volumeDraftTimerRef.current !== null) clearTimeout(volumeDraftTimerRef.current)
        volumeDraftTimerRef.current = setTimeout(() => setVolumeDraft(null), 900)
        const now = Date.now()
        if (now - volumeSentRef.current > 70) {
          volumeSentRef.current = now
          void postCommand('volume', value, false, activeVolumeTarget)
        } else {
          if (volumeTimerRef.current !== null) clearTimeout(volumeTimerRef.current)
          volumeTimerRef.current = setTimeout(() => {
            volumeSentRef.current = Date.now()
            void postCommand('volume', value, false, activeVolumeTarget)
          }, 80)
        }
      }

      const toggleMute = () => {
        if (!volumeReady) return
        const next = !muted
        setMuteDraft(next)
        void postCommand('mute', undefined, true, activeVolumeTarget).then((ok) => {
          if (!ok) setMuteDraft(null)
        })
        if (draftClearTimerRef.current !== null) clearTimeout(draftClearTimerRef.current)
        draftClearTimerRef.current = setTimeout(() => setMuteDraft(null), 900)
      }

      const cycleVolumeTarget = (event) => {
        event.preventDefault()
        if (!music.panelAvailable || !volumeReady) return
        const next = activeVolumeTarget === 'panel' ? 'system' : 'panel'
        setVolumeTarget(next)
        setVolumeDraft(null)
        setMuteDraft(null)
        setNotice(next === 'panel' ? t('volumeSwitchedPanel') : t('volumeSwitchedSystem'))
      }

      const switchMode = (next) => {
        if (next === 'dsh' && !music.panelAvailable) return
        music.setMode(next)
        setVolumeTarget(null)
        setVolumeDraft(null)
        setMuteDraft(null)
      }

      const clickPanelEntry = () => {
        const entry = document.querySelector('.mp-side-icon') || document.querySelector('[data-music-panel-row]')
        if (!(entry instanceof HTMLElement)) return false
        entry.click()
        return true
      }

      const openLyrics = () => {
        if (document.querySelector('.mp-np.is-open') !== null) return
        if (lyricsTimerRef.current !== null) clearInterval(lyricsTimerRef.current)
        const existing = document.querySelector('button.mpv3-player-cover')
        if (existing instanceof HTMLElement) {
          existing.click()
          return
        }
        if (!clickPanelEntry()) {
          setNotice(t('lyricsUnavailable'))
          return
        }
        let attempts = 0
        lyricsTimerRef.current = setInterval(() => {
          attempts += 1
          const cover = document.querySelector('button.mpv3-player-cover')
          if (cover instanceof HTMLElement) {
            clearInterval(lyricsTimerRef.current)
            lyricsTimerRef.current = null
            cover.click()
          } else if (attempts >= 24) {
            clearInterval(lyricsTimerRef.current)
            lyricsTimerRef.current = null
            setNotice(t('lyricsUnavailable'))
          }
        }, 100)
      }

      const openPanelHome = () => {
        if (lyricsTimerRef.current !== null) {
          clearInterval(lyricsTimerRef.current)
          lyricsTimerRef.current = null
        }
        const lyrics = document.querySelector('.mp-np.is-open')
        if (lyrics !== null) {
          const close = lyrics.querySelector('.mp-np-head button')
          if (close instanceof HTMLElement) close.click()
        }
        const root = document.querySelector('.mpv3-root')
        if (!(root instanceof HTMLElement) || root.getClientRects().length === 0) clickPanelEntry()
      }

      const commitSeek = () => {
        const value = seekRef.current
        if (value === null || !canSeek) return
        seekRef.current = null
        void postCommand('seek', value).then((ok) => {
          if (!ok) setSeekDraft(null)
        })
        setTimeout(() => setSeekDraft(null), 900)
      }

      const nudge = (delta) => {
        if (!canSeek) return
        const target = Math.min(duration, Math.max(0, currentPosition + delta))
        seekRef.current = target
        setSeekDraft(target)
        void postCommand('seek', target).then((ok) => {
          if (!ok) setSeekDraft(null)
        })
        setTimeout(() => setSeekDraft(null), 900)
      }

      const totalTime = duration > 0
        ? (showRemaining
          ? `-${formatTime(Math.max(0, duration - currentPosition))}`
          : formatTime(duration))
        : '0:00'

      const title = offline
        ? t('offlineTitle')
        : connecting
          ? t('connectingTitle')
          : hasSession
            ? (state.title || t('unknownTitle'))
            : t('idleTitle')
      const artist = offline
        ? t('offlineHint')
        : connecting
          ? t('connectingHint')
          : hasSession
            ? (state.artist || t('unknownArtist'))
            : t('idleHint')

      const coverUrl = typeof state?.coverUrl === 'string' && state.coverUrl !== ''
        ? state.coverUrl
        : state?.coverVersion
          ? `${COVER_URL}?v=${encodeURIComponent(String(state.coverVersion))}`
          : null

      const rootStyle = docked
        ? undefined
        : position === null
          ? { left: '292px', bottom: '12px' }
          : { left: `${position.x}px`, top: `${position.y}px` }

      const progressPercent = duration > 0 ? Math.min(100, Math.max(0, (currentPosition / duration) * 100)) : 0
      const volumePercent = Math.min(100, Math.max(0, volume * 100))

      return h(React.Fragment, null,
        h('style', null, CSS),
        h('div', {
          ref: rootRef,
          className: `mw-root${docked ? ' is-docked' : ''}${dragging ? ' is-dragging' : ''}`,
          style: rootStyle,
        },
          notice !== '' ? h('div', { className: 'mw-notice', role: 'status' }, notice) : null,
          h('div', {
            className: 'mw-main',
            title: docked ? undefined : t('dragHint'),
            onPointerDown: beginDrag,
            onPointerMove: moveDrag,
            onPointerUp: endDrag,
            onPointerCancel: endDrag,
          },
            h('button', {
              type: 'button',
              className: 'mw-cover',
              title: `${t('openLyrics')} / ${t('openPanelHome')} · ${title}`,
              'aria-label': t('openLyrics'),
              onClick: openLyrics,
              onContextMenu: (event) => {
                event.preventDefault()
                openPanelHome()
              },
            },
              coverUrl !== null && !coverFailed
                ? h('img', {
                  src: coverUrl,
                  alt: '',
                  draggable: false,
                  onError: () => setCoverFailed(true),
                })
                : h(CoverFallback),
            ),
            h('div', { className: 'mw-info' },
              h(MarqueeText, { text: title, className: 'mw-title', replayLabel: t('replayScroll') }),
              h(MarqueeText, { text: errorText || artist, className: 'mw-artist', replayLabel: t('replayScroll') }),
              h('div', { className: 'mw-controls' },
                h('button', {
                  type: 'button',
                  className: 'mw-button',
                  title: t('previous'),
                  'aria-label': t('previous'),
                  disabled: !canPrev,
                  onClick: () => { void postCommand('prev') },
                }, h(PreviousIcon)),
                h('button', {
                  type: 'button',
                  className: 'mw-button mw-play',
                  title: playing ? t('pause') : t('play'),
                  'aria-label': playing ? t('pause') : t('play'),
                  disabled: !canToggle,
                  onClick: () => { void postCommand('toggle') },
                }, playing ? h(PauseIcon) : h(PlayIcon)),
                h('button', {
                  type: 'button',
                  className: 'mw-button',
                  title: t('next'),
                  'aria-label': t('next'),
                  disabled: !canNext,
                  onClick: () => { void postCommand('next') },
                }, h(NextIcon)),
                music.panelAvailable
                  ? h('div', {
                    className: 'mw-mode',
                    role: 'group',
                    'aria-label': t('panelPlayer'),
                  },
                    h('button', {
                      type: 'button',
                      className: `mw-mode-btn${music.mode === 'system' ? ' is-active' : ''}`,
                      title: t('systemPlayer'),
                      'aria-label': t('systemPlayer'),
                      'aria-pressed': music.mode === 'system',
                      onClick: () => switchMode('sys'),
                    }, 'SYS'),
                    h('button', {
                      type: 'button',
                      className: `mw-mode-btn${music.mode === 'panel' ? ' is-active' : ''}`,
                      title: t('panelPlayer'),
                      'aria-label': t('panelPlayer'),
                      'aria-pressed': music.mode === 'panel',
                      onClick: () => switchMode('dsh'),
                    }, 'DSH'),
                  )
                  : null,
              ),
            ),
          ),
          h('div', { className: 'mw-volume' },
            h('button', {
              type: 'button',
              className: 'mw-button mw-mute',
              title: `${muted ? t('unmute') : t('mute')} · ${activeVolumeTarget === 'panel' ? t('panelVolume') : t('systemVolume')}`,
              'aria-label': muted ? t('unmute') : t('mute'),
              'aria-pressed': muted,
              'data-volume-target': activeVolumeTarget,
              disabled: !volumeReady,
              onClick: toggleMute,
              onContextMenu: cycleVolumeTarget,
            }, h(SpeakerIcon, { muted })),
            h('div', { className: 'mw-slider', title: `${t('volume')} ${Math.round(volumePercent)}% · ${activeVolumeTarget === 'panel' ? t('panelVolume') : t('systemVolume')}` },
              h('div', { className: 'mw-track' },
                h('div', { className: 'mw-fill', style: { width: `${volumePercent}%` } }),
              ),
              h('div', { className: 'mw-thumb', style: { left: `${volumePercent}%` } }),
              h('input', {
                className: 'mw-range',
                type: 'range',
                min: 0,
                max: 1,
                step: 0.01,
                value: volume,
                disabled: !volumeReady,
                'aria-label': t('volume'),
                onChange: (event) => updateVolume(event.target.value),
                onPointerUp: () => {
                  if (volumeDraft !== null) void postCommand('volume', volumeDraft, false, activeVolumeTarget)
                },
              }),
            ),
          ),
          h('div', { className: 'mw-times' },
            h('span', { className: 'mw-time' }, formatTime(currentPosition)),
            h('div', {
              className: 'mw-adjust',
              role: 'group',
              'aria-label': t('stepSeconds'),
            },
              h('button', {
                type: 'button',
                className: 'mw-adjust-btn',
                disabled: !canSeek,
                title: `${t('seekBack')} ${seekStep} ${t('seconds')}`,
                'aria-label': `${t('seekBack')} ${seekStep} ${t('seconds')}`,
                onClick: () => nudge(-seekStep),
              }, '←'),
              [5, 10, 30].map((seconds) => h('button', {
                key: seconds,
                type: 'button',
                className: `mw-step${seekStep === seconds ? ' is-active' : ''}`,
                'aria-pressed': seekStep === seconds,
                title: `${seconds} ${t('seconds')}`,
                onClick: () => setSeekStep(seconds),
              }, String(seconds))),
              h('button', {
                type: 'button',
                className: 'mw-adjust-btn',
                disabled: !canSeek,
                title: `${t('seekForward')} ${seekStep} ${t('seconds')}`,
                'aria-label': `${t('seekForward')} ${seekStep} ${t('seconds')}`,
                onClick: () => nudge(seekStep),
              }, '→'),
            ),
            h('button', {
              type: 'button',
              className: 'mw-time is-total mw-time-btn',
              disabled: !(duration > 0),
              title: showRemaining ? t('showTotal') : t('showRemaining'),
              'aria-label': showRemaining ? t('showTotal') : t('showRemaining'),
              onClick: () => setShowRemaining((value) => !value),
            }, totalTime),
          ),
          h('div', { className: 'mw-progress-wrap' },
            h('div', { className: 'mw-progress' },
            h('div', { className: 'mw-slider', title: `${t('progress')} ${formatTime(currentPosition)} / ${formatTime(duration)}` },
              h('div', { className: 'mw-track' },
                h('div', { className: 'mw-fill', style: { width: `${progressPercent}%` } }),
              ),
              h('div', { className: 'mw-thumb', style: { left: `${progressPercent}%` } }),
              h('input', {
                className: 'mw-range',
                type: 'range',
                min: 0,
                max: duration > 0 ? duration : 100,
                step: 1,
                value: duration > 0 ? Math.min(duration, Math.max(0, currentPosition)) : 0,
                disabled: !canSeek,
                'aria-label': t('progress'),
                onChange: (event) => {
                  const value = Number(event.target.value)
                  if (!Number.isFinite(value)) return
                  seekRef.current = value
                  setSeekDraft(value)
                },
                onPointerUp: commitSeek,
                onKeyUp: (event) => {
                  if (event.key.startsWith('Arrow') || event.key === 'Home' || event.key === 'End' || event.key === 'PageUp' || event.key === 'PageDown') commitSeek()
                },
                onBlur: commitSeek,
              }),
            ),
            ),
            showChorus
              ? h('button', {
                type: 'button',
                className: 'mw-chorus',
                style: { left: `${chorusFraction * 100}%` },
                title: `${t('chorusMarker')} · ${formatTime(chorusStart)}`,
                'aria-label': `${t('chorusMarker')} ${formatTime(chorusStart)}`,
                disabled: !canSeek,
                onClick: (event) => {
                  event.stopPropagation()
                  if (!canSeek) return
                  const target = Math.max(0, Number(chorusStart))
                  seekRef.current = target
                  setSeekDraft(target)
                  void postCommand('seek', target).then((ok) => {
                    if (!ok) setSeekDraft(null)
                  })
                  setTimeout(() => setSeekDraft(null), 900)
                },
              })
              : null,
          ),
        ),
      )
    }

    const DOCK_ID = 'dsh-music-widget-dock'

    function SidebarDock({ ctx }) {
      const [dock, setDock] = React.useState(null)

      React.useEffect(() => {
        let node = null
        let timer = 0
        let disposed = false

        const sync = () => {
          if (disposed) return
          const viewport = document.querySelector('[data-sidebar-scrollport]')
          const settingsSlot = document.querySelector('[data-slot="sidebar.settings"]')
          const balanceFooter = document.querySelector('.balance-footer')
          const foot = settingsSlot?.parentElement?.parentElement || balanceFooter?.parentElement
          const wideEnough = viewport instanceof HTMLElement && viewport.clientWidth >= 200
          if (!wideEnough || !(foot instanceof HTMLElement)) {
            if (viewport instanceof HTMLElement) {
              viewport.classList.remove('mw-sidebar-fixed-nav')
              viewport.querySelectorAll('.mw-workspace-fill').forEach((element) => element.classList.remove('mw-workspace-fill'))
            }
            if (node !== null) {
              node.remove()
              node = null
              setDock(null)
            }
            return
          }
          viewport.classList.add('mw-sidebar-fixed-nav')
          const workspaceHeader = viewport.querySelector('[data-sidebar-workspace-header]')
          if (workspaceHeader !== null) {
            let ancestor = workspaceHeader.parentElement
            while (ancestor !== null && ancestor !== viewport) {
              ancestor.classList.add('mw-workspace-fill')
              ancestor = ancestor.parentElement
            }
          }
          if (node === null || !node.isConnected) {
            const existing = document.getElementById(DOCK_ID)
            node = existing instanceof HTMLElement ? existing : document.createElement('div')
            node.id = DOCK_ID
            node.className = 'mw-sidebar-dock'
            if (!node.isConnected) foot.insertBefore(node, foot.firstChild)
            setDock(node)
          }
          if (node.parentElement !== foot || foot.firstElementChild !== node) {
            foot.insertBefore(node, foot.firstChild)
          }
        }

        sync()
        timer = window.setInterval(sync, 700)
        window.addEventListener('resize', sync)
        return () => {
          disposed = true
          window.clearInterval(timer)
          window.removeEventListener('resize', sync)
          if (node !== null) node.remove()
          const viewport = document.querySelector('[data-sidebar-scrollport]')
          if (viewport instanceof HTMLElement) {
            viewport.classList.remove('mw-sidebar-fixed-nav')
            viewport.querySelectorAll('.mw-workspace-fill').forEach((element) => element.classList.remove('mw-workspace-fill'))
          }
        }
      }, [])

      if (dock === null) return null
      return ReactDOM.createPortal(h(MusicWidget, { ctx, docked: true }), dock)
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, dictionaries), 'music-widget: locale dictionaries')
        ctx.effect(
          () => ctx.slots.inject('shell.overlay', () => ctx.slots.register({
            name: 'shell.overlay',
            id: 'dsh-music-widget',
            order: 120,
          }, () => h(SidebarDock, { ctx }))),
          'music-widget: sidebar dock',
        )
      },
    }
  },
})
