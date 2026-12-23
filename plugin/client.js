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
    const CONFIG_KEY = 'dsh-music-widget.config.v1'
    const GUIDE_KEY = 'dsh-music-widget.guide.v1'
    const PANEL_PLAYER_KEY = '__dshMusicPlayer'
    const PANEL_POLL_MS = 320
    const EDGE = 8
    const VERSION = '1.8.46'
    const FEEDBACK_URL = 'https://github.com/Harry-FXH/dsh-music-widget/issues/new'

    function greatestCommonDivisor(a, b) {
      let x = Math.abs(Math.round(a))
      let y = Math.abs(Math.round(b))
      while (y !== 0) {
        const next = x % y
        x = y
        y = next
      }
      return x
    }

    function lyricPollInterval(offsetMs) {
      const offset = Number(offsetMs)
      const base = greatestCommonDivisor(500, Number.isFinite(offset) ? offset : 0)
      // 500ms 与歌词偏移的最大公因数；下限 25ms，避免 5ms 档位把渲染和本地同步打满。
      return Math.max(25, Math.min(500, base || 500))
    }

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
        settings: '设置',
        close: '关闭',
        about: '关于',
        version: '版本',
        swapClicks: '左右键操作反转',
        swapClicksHint: '封面和音量按钮的左右键作用互换',
        hoverTips: '悬停选项',
        hoverTipsHint: '开启后隐藏鼠标悬停提示',
        startupPage: '启动时默认页',
        startupNone: '保持关闭',
        startupHome: '音乐主页',
        startupLyrics: '歌词页',
        timeDefault: '时间后项默认',
        timeTotal: '显示总时长',
        timeRemaining: '显示剩余时间',
        lyricCalibration: '悬浮窗歌词校准',
        lyricCalibrationHint: '点击按钮在当前值基础上增减，单位毫秒；正值提前，负值延后',
        lyricAlign: '歌词对齐',
        lyricAlignLeft: '靠左',
        lyricAlignCenter: '居中',
        lyricAlignRight: '靠右',
        localApp: '本地应用',
        localAppHint: '填写 exe 完整路径，输入后自动保存',
        localAppPlaceholder: 'D:\\KGMusic\\KuGou.exe',
        localAppPick: '选择文件…',
        localAppPicking: '正在选择…',
        localAppSelected: '已选择路径',
        localAppLaunch: '启动应用',
        localAppStarting: '正在启动…',
        localAppStarted: '已启动',
        localAppEmpty: '请先填写应用路径',
        localAppFailed: '启动失败',
        floatingWindow: '显示悬浮窗',
        closeFloating: '关闭悬浮窗',
        floatingUnavailable: '当前环境不支持独立悬浮窗',
        floatingOpen: '悬浮窗已打开',
        usageGuide: '使用说明',
        feedback: '提交反馈',
        feedbackHint: '在 GitHub 仓库提交 Issue',
        guideTitle: '欢迎使用 DSH 音乐控件',
        guideLead: '一个贴在侧边栏底部的透明播放器，支持 dsh-music-panel 与 Windows 系统播放器。',
        guidePanel: '已适配 dsh-music-panel：优先读取它的播放状态、封面和歌曲高潮；没有面板时自动回退到系统播放器。',
        guideCover: '封面：左键打开歌词页，右键打开音乐主页（可在设置中反转）。',
        guideControls: '控制：上一首 / 播放暂停 / 下一首；右侧 SYS / DSH 切换系统与插件。',
        guideBars: '音量：左键静音，右键切换系统/插件音量；进度条下方的三角是高潮起点，点击可跳转。',
        guideTime: '时间行：点击总时长切换剩余时间，← 5 10 30 → 可快速跳转。',
        guideStart: '开始使用',
        guideReopen: '再次查看使用说明',
        guideDontShow: '不再自动显示',
        volumeValue: '音量值',
        panelHome: '音乐主页',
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
        settings: 'Settings',
        close: 'Close',
        about: 'About',
        version: 'Version',
        swapClicks: 'Swap left/right click',
        swapClicksHint: 'Swap primary and secondary click actions for cover and volume',
        hoverTips: 'Hover hints',
        hoverTipsHint: 'Hide tooltips shown when hovering',
        startupPage: 'Default page at startup',
        startupNone: 'Keep closed',
        startupHome: 'Music home',
        startupLyrics: 'Lyrics',
        timeDefault: 'Trailing time shows',
        timeTotal: 'Total duration',
        timeRemaining: 'Remaining time',
        lyricCalibration: 'Floating lyrics calibration',
        lyricCalibrationHint: 'Adjusts the current value; positive advances, negative delays (ms)',
        lyricAlign: 'Lyric alignment',
        lyricAlignLeft: 'Left',
        lyricAlignCenter: 'Center',
        lyricAlignRight: 'Right',
        localApp: 'Local app',
        localAppHint: 'Full path to an exe; saved as you type',
        localAppPlaceholder: 'D:\\KGMusic\\KuGou.exe',
        localAppPick: 'Choose file…',
        localAppPicking: 'Choosing…',
        localAppSelected: 'Path selected',
        localAppLaunch: 'Launch app',
        localAppStarting: 'Launching…',
        localAppStarted: 'Launched',
        localAppEmpty: 'Enter an app path first',
        localAppFailed: 'Launch failed',
        floatingWindow: 'Show floating window',
        closeFloating: 'Close floating window',
        floatingUnavailable: 'This environment cannot open a floating window',
        floatingOpen: 'Floating window opened',
        usageGuide: 'Usage guide',
        feedback: 'Send feedback',
        feedbackHint: 'Open an issue on the GitHub repository',
        guideTitle: 'Welcome to DSH Music Widget',
        guideLead: 'A transparent player docked at the bottom of the sidebar, supporting dsh-music-panel and Windows system media.',
        guidePanel: 'dsh-music-panel is preferred: its playback state, artwork and chorus time are used first, with the system player as fallback.',
        guideCover: 'Cover: left-click for lyrics, right-click for the music home (swappable in Settings).',
        guideControls: 'Controls: previous / play-pause / next; SYS and DSH switch between system and plugin players.',
        guideBars: 'Volume: left-click mutes, right-click switches system/plugin volume. The triangle under the progress bar marks the chorus and seeks to it.',
        guideTime: 'Time row: click the trailing time to show remaining; ← 5 10 30 → seeks quickly.',
        guideStart: 'Get started',
        guideReopen: 'Show the guide again',
        guideDontShow: 'Do not show automatically',
        volumeValue: 'Volume value',
        panelHome: 'Music home',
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
      .mw-root.is-docked .mw-button.mw-settings-button { width: 22px; height: 22px; }
      .mw-button.mw-float-close {
        position: absolute;
        top: 2px;
        right: 2px;
        width: 20px;
        height: 20px;
        z-index: 2;
      }
      .mw-volume-value {
        flex: 0 0 auto;
        min-width: 22px;
        text-align: right;
        color: rgba(255, 255, 255, 0.88);
        font-size: 9.5px;
        font-weight: 700;
        line-height: 1;
        font-variant-numeric: tabular-nums;
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.72);
      }
      .mw-settings {
        width: 264px;
        max-height: calc(100vh - 24px);
        overflow-y: auto;
        padding: 12px;
        border-radius: 13px;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: linear-gradient(180deg, rgba(24, 27, 37, 0.98), rgba(15, 17, 24, 0.98));
        box-shadow: 0 16px 42px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.06);
        color: rgba(255, 255, 255, 0.92);
        font: 500 11px/1.4 "Microsoft YaHei UI", "Microsoft YaHei", "Segoe UI", system-ui, sans-serif;
        text-shadow: none;
        user-select: text;
        -webkit-user-select: text;
        pointer-events: auto;
        z-index: 1800;
      }
      .mw-settings-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 8px;
        padding-bottom: 7px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      }
      .mw-settings-title { font-size: 12.5px; font-weight: 800; letter-spacing: 0.02em; }
      .mw-settings-close {
        width: 20px;
        height: 20px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.08);
        color: #fff;
        cursor: pointer;
        line-height: 20px;
        font-size: 14px;
      }
      .mw-settings-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 6px 0;
      }
      .mw-settings-copy { min-width: 0; }
      .mw-settings-label { display: block; font-size: 11px; font-weight: 700; }
      .mw-settings-hint { display: block; margin-top: 1px; color: rgba(255, 255, 255, 0.5); font-size: 9.5px; line-height: 1.35; }
      .mw-switch {
        position: relative;
        flex: 0 0 32px;
        width: 32px;
        height: 18px;
        margin: 0;
        padding: 0;
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.12);
        cursor: pointer;
        transition: background-color 120ms ease;
      }
      .mw-switch::after {
        content: "";
        position: absolute;
        top: 2px;
        left: 2px;
        width: 12px;
        height: 12px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.82);
        transition: transform 120ms ease;
      }
      .mw-switch.is-on { background: var(--dsw-alias-state-business-primary, #4176e6); }
      .mw-switch.is-on::after { transform: translateX(14px); background: #fff; }
      .mw-settings-select {
        max-width: 126px;
        margin: 0;
        padding: 3px 4px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 6px;
        background: rgba(255, 255, 255, 0.08);
        color: #fff;
        font: inherit;
        font-size: 10px;
        cursor: pointer;
      }
      .mw-settings-select option { background: #191c25; color: #fff; }
      .mw-cal-row {
        display: grid;
        grid-template-columns: repeat(9, minmax(0, 1fr));
        align-items: center;
        gap: 3px;
        width: 100%;
      }
      .mw-cal-btn {
        min-width: 0;
        height: 24px;
        margin: 0;
        padding: 0 1px;
        border: 1px solid rgba(255, 255, 255, 0.13);
        border-radius: 5px;
        background: rgba(255, 255, 255, 0.06);
        color: rgba(255, 255, 255, 0.82);
        font: 700 9px/1 "Segoe UI", "Microsoft YaHei UI", sans-serif;
        font-variant-numeric: tabular-nums;
        cursor: pointer;
      }
      .mw-cal-btn:hover { background: rgba(255, 255, 255, 0.13); }
      .mw-cal-current {
        min-width: 0;
        width: 100%;
        height: 24px;
        margin: 0;
        padding: 0 1px;
        border: 1px solid rgba(120, 170, 255, 0.7);
        border-radius: 5px;
        background: rgba(65, 118, 230, 0.35);
        color: #fff;
        font: 800 9px/1 "Segoe UI", "Microsoft YaHei UI", sans-serif;
        font-variant-numeric: tabular-nums;
        text-align: center;
        outline: none;
        appearance: textfield;
        -moz-appearance: textfield;
      }
      .mw-cal-current::-webkit-outer-spin-button,
      .mw-cal-current::-webkit-inner-spin-button { margin: 0; -webkit-appearance: none; }
      .mw-settings-divider { height: 1px; margin: 7px 0; background: rgba(255, 255, 255, 0.1); }
      .mw-settings-action {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        margin: 0;
        padding: 5px 8px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 6px;
        background: rgba(255, 255, 255, 0.08);
        color: #fff;
        font: inherit;
        font-size: 10px;
        cursor: pointer;
        text-decoration: none;
      }
      .mw-settings-action:hover { background: rgba(255, 255, 255, 0.16); }
      .mw-settings-action.is-primary {
        border-color: transparent;
        background: var(--dsw-alias-state-business-primary, #4176e6);
        color: #fff;
      }
      .mw-settings-stack.mw-calibration {
        margin-top: 2px;
        padding-top: 8px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
      }
      .mw-settings-stack {
        display: flex;
        flex-direction: column;
        gap: 5px;
        padding: 6px 0;
      }
      .mw-settings-input {
        width: 100%;
        box-sizing: border-box;
        margin: 0;
        padding: 5px 6px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 6px;
        background: rgba(255, 255, 255, 0.08);
        color: #fff;
        font: inherit;
        font-size: 10px;
        outline: none;
      }
      .mw-settings-input:focus { border-color: rgba(120, 160, 255, 0.8); }
      .mw-settings-input::placeholder { color: rgba(255, 255, 255, 0.32); }
      .mw-settings-app-actions { display: flex; gap: 5px; }
      .mw-settings-pick, .mw-settings-launch { flex: 1 1 0; width: auto; min-width: 0; }
      .mw-settings-action:disabled { opacity: 0.5; cursor: default; }
      .mw-settings-status {
        color: rgba(255, 255, 255, 0.55);
        font-size: 9px;
        line-height: 1.35;
        overflow-wrap: anywhere;
      }
      .mw-settings-about {
        padding: 7px 8px;
        border-radius: 7px;
        background: rgba(255, 255, 255, 0.05);
        color: rgba(255, 255, 255, 0.66);
        font-size: 9.5px;
        line-height: 1.45;
      }
      .mw-settings-about strong { color: #fff; font-size: 10.5px; }
      .mw-settings-links {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        margin-top: 8px;
      }
      .mw-guide-backdrop {
        position: fixed;
        inset: 0;
        z-index: 2100;
        display: grid;
        place-items: center;
        padding: 18px;
        background: rgba(4, 6, 11, 0.58);
        -webkit-backdrop-filter: blur(5px);
        backdrop-filter: blur(5px);
        pointer-events: auto;
      }
      .mw-guide {
        width: min(430px, 100%);
        max-height: calc(100vh - 36px);
        overflow-y: auto;
        padding: 17px 18px 15px;
        border-radius: 14px;
        border: 1px solid rgba(255, 255, 255, 0.15);
        background: linear-gradient(180deg, rgba(25, 28, 39, 0.99), rgba(14, 16, 23, 0.99));
        box-shadow: 0 24px 70px rgba(0, 0, 0, 0.55);
        color: rgba(255, 255, 255, 0.9);
        font: 500 12px/1.55 "Microsoft YaHei UI", "Microsoft YaHei", "Segoe UI", system-ui, sans-serif;
        text-shadow: none;
        user-select: text;
        -webkit-user-select: text;
      }
      .mw-guide h2 { margin: 0 0 4px; color: #fff; font-size: 16px; line-height: 1.3; }
      .mw-guide p { margin: 0 0 9px; color: rgba(255, 255, 255, 0.72); }
      .mw-guide ul { margin: 0 0 11px; padding-left: 16px; }
      .mw-guide li { margin: 4px 0; }
      .mw-guide .mw-guide-panel { color: #cfdcff; }
      .mw-guide-actions { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; margin-top: 4px; }
      .mw-guide-primary {
        padding: 7px 14px;
        border: 0;
        border-radius: 7px;
        background: var(--dsw-alias-state-business-primary, #4176e6);
        color: #fff;
        font: inherit;
        font-weight: 700;
        cursor: pointer;
      }
      .mw-guide-link {
        color: rgba(255, 255, 255, 0.68);
        font-size: 10.5px;
        text-decoration: underline;
        text-underline-offset: 2px;
        cursor: pointer;
        background: transparent;
        border: 0;
        padding: 0;
        font-family: inherit;
      }
      .mw-root.is-float {
        position: relative !important;
        left: auto !important;
        top: auto !important;
        right: auto !important;
        bottom: auto !important;
        width: 100%;
        max-width: none;
        padding: 10px 12px 8px;
        border-radius: 13px;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: linear-gradient(180deg, rgba(24, 27, 37, 0.985), rgba(14, 16, 23, 0.985));
        box-shadow: 0 16px 42px rgba(0, 0, 0, 0.45);
      }
      .mw-root.is-float .mw-main { gap: 9px; cursor: default; }
      .mw-root.is-float .mw-cover { width: 62px; height: 62px; flex-basis: 62px; }
      .mw-root.is-float .mw-title { font-size: 13px; }
      .mw-root.is-float .mw-artist { font-size: 11px; }
      .mw-root.is-float .mw-controls { margin-top: 3px; }
      .mw-root.is-float .mw-button { width: 24px; height: 24px; }
      .mw-root.is-float .mw-button.mw-play { width: 29px; height: 29px; }
      .mw-root.is-float .mw-button.mw-settings-button { display: none; }
      .mw-root.is-float .mw-volume { margin-top: 5px; }
      .mw-root.is-float .mw-times { margin: 5px 1px 4px; }
      .mw-root.is-float .mw-chorus { top: 9px; }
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

    let hideHoverTips = false
    function tip(value) { return hideHoverTips ? undefined : value }

    const DEFAULT_CONFIG = {
      swapClicks: false,
      startupPage: 'none',
      timeMode: 'total',
      hideTips: false,
      lyricOffset: 500,
      lyricAlign: 'center',
      localAppPath: '',
    }

    function readConfig() {
      try {
        const raw = window.localStorage.getItem(CONFIG_KEY)
        if (raw === null) return { ...DEFAULT_CONFIG }
        const value = JSON.parse(raw)
        return {
          swapClicks: value?.swapClicks === true,
          startupPage: value?.startupPage === 'home' || value?.startupPage === 'lyrics' ? value.startupPage : 'none',
          timeMode: value?.timeMode === 'remaining' ? 'remaining' : 'total',
          hideTips: value?.hideTips === true,
          lyricOffset: (() => {
            const offset = Number(value?.lyricOffset)
            return Number.isFinite(offset) ? Math.max(-2000, Math.min(2000, Math.round(offset))) : 500
          })(),
          lyricAlign: value?.lyricAlign === 'left' || value?.lyricAlign === 'right' ? value.lyricAlign : 'center',
          localAppPath: typeof value?.localAppPath === 'string' ? value.localAppPath.slice(0, 1024) : '',
        }
      } catch {
        return { ...DEFAULT_CONFIG }
      }
    }

    function saveConfig(config) {
      try {
        window.localStorage.setItem(CONFIG_KEY, JSON.stringify(config))
      } catch {
        // Settings remain usable for this session when storage is unavailable.
      }
    }

    function readGuideSeen() {
      try {
        return window.localStorage.getItem(GUIDE_KEY) === '1'
      } catch {
        return false
      }
    }

    function markGuideSeen() {
      try {
        window.localStorage.setItem(GUIDE_KEY, '1')
      } catch {
        // The guide still closes for this session.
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

      const duration = Math.max(0, Number(track.durationSec) || Number(snapshot.duration) || 0)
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
          trackPath: typeof track.path === 'string' ? track.path : '',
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
        setStart(null)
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
            if (!alive) return
            chorusStartCache.set(key, null)
            setStart(null)
          })
        return () => {
          alive = false
          controller.abort()
        }
      }, [key])

      return start
    }


    const lyricCache = new Map()

    function parseLrcText(text) {
      const lines = []
      if (typeof text !== 'string' || text === '') return lines
      for (const raw of text.split(/\r?\n/)) {
        const stamps = [...raw.matchAll(/\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g)]
        if (stamps.length === 0) continue
        const body = raw.replace(/\[[^\]]+\]/g, '').trim()
        for (const stamp of stamps) {
          const fraction = stamp[3] === undefined ? 0 : Number(`0.${stamp[3].padEnd(3, '0')}`)
          lines.push({ t: Number(stamp[1]) * 60 + Number(stamp[2]) + fraction, text: body, translation: '' })
        }
      }
      return lines.sort((a, b) => a.t - b.t)
    }

    function normalizeLyricLines(payload) {
      const source = Array.isArray(payload?.lines) ? payload.lines : parseLrcText(payload?.lrc || '')
      const lines = source
        .map((line) => ({
          t: Number(line?.t ?? line?.time ?? 0),
          end: Number(line?.end ?? 0),
          text: String(line?.text ?? '').trim(),
          translation: String(line?.translation ?? '').trim(),
        }))
        .filter((line) => Number.isFinite(line.t) && line.text !== '')
      if (lines.length === 0) return []
      const translationText = typeof payload?.translation === 'string' ? payload.translation : ''
      if (translationText !== '') {
        const translated = parseLrcText(translationText)
        if (translated.length > 0) {
          for (const line of lines) {
            if (line.translation !== '') continue
            const near = translated.find((item) => Math.abs(item.t - line.t) < 0.05)
            if (near) line.translation = near.text
          }
        } else {
          const rows = translationText.split(/\r?\n/).map((row) => row.trim())
          if (rows.length === lines.length) lines.forEach((line, index) => { if (line.translation === '') line.translation = rows[index] })
        }
      }
      return lines
    }

    /** Load timed lyric lines for the current panel track and expose the current line. */
    function useCurrentLyrics(source, provider, id, path, position) {
      const onlineKey = provider !== '' && id !== '' ? `${provider}:${id}` : ''
      const localKey = path !== '' ? `path:${path}` : ''
      const key = source === 'panel' ? (onlineKey || localKey) : ''
      const [lyrics, setLyrics] = React.useState(() => (key !== '' && lyricCache.has(key) ? lyricCache.get(key) : []))
      React.useEffect(() => {
        if (key === '') { setLyrics([]); return undefined }
        if (lyricCache.has(key)) { setLyrics(lyricCache.get(key)); return undefined }
        const controller = new AbortController()
        const url = onlineKey !== ''
          ? `/music/online/lyric?provider=${encodeURIComponent(provider)}&id=${encodeURIComponent(id)}`
          : `/music/lyrics?path=${encodeURIComponent(path)}`
        void fetch(url, { cache: 'no-store', headers: { accept: 'application/json' }, signal: controller.signal })
          .then((response) => (response.ok ? response.json() : null))
          .then((payload) => {
            if (!payload?.ok) return
            const lines = normalizeLyricLines(payload)
            lyricCache.set(key, lines)
            setLyrics(lines)
          })
          .catch(() => { })
        return () => controller.abort()
      }, [key, onlineKey, localKey, provider, id, path])
      const at = Number(position) || 0
      let index = -1
      for (let i = lyrics.length - 1; i >= 0; i -= 1) {
        if (at >= lyrics[i].t) { index = i; break }
      }
      if (lyrics.length === 0) return { text: '', translation: '', hasLyrics: false, index: -1, lines: [] }
      if (index < 0) {
        // 前奏阶段也先给第一句，避免切换前先闪一帧空白。
        const first = lyrics[0]
        return { text: first.text, translation: first.translation, hasLyrics: true, index: 0, lines: lyrics }
      }
      let shownIndex = index
      const line = lyrics[index]
      if (line.end > line.t && at >= line.end && index + 1 < lyrics.length) {
        // 当前句已结束、下一句还没到：直接顶下一句，填掉中间黑屏。
        shownIndex = index + 1
      }
      const shown = lyrics[shownIndex]
      const next = lyrics[shownIndex + 1]
      return {
        text: shown.text,
        translation: shown.translation || (next ? next.text : ''),
        hasLyrics: true,
        index: shownIndex,
        lines: lyrics,
      }
    }

    /**
     * 极端快歌兜底：位置一次跨过 2 行时，把漏掉的行压进最多 2 条的临时队列，
     * 每条停留 150ms 后立即回到当前行。队列只保留文本，播完清空，不累积历史。
     */
    function useQueuedLyrics(input, playing) {
      const [shown, setShown] = React.useState(input)
      const inputRef = React.useRef(input)
      const lastIndexRef = React.useRef(-1)
      const queueRef = React.useRef([])
      const timerRef = React.useRef(null)
      inputRef.current = input

      React.useEffect(() => {
        const clear = () => {
          queueRef.current = []
          if (timerRef.current !== null) {
            clearTimeout(timerRef.current)
            timerRef.current = null
          }
        }
        const index = Number(input.index)
        if (!input.hasLyrics || !playing) {
          clear()
          lastIndexRef.current = index
          setShown(input)
          return
        }
        const last = lastIndexRef.current
        if (last < 0) {
          lastIndexRef.current = index
          setShown(input)
          return
        }
        if (index > last + 1 && index - last <= 3 && timerRef.current === null) {
          const lines = Array.isArray(input.lines) ? input.lines : []
          const missed = lines.slice(last + 1, index).slice(-2)
          if (missed.length > 0) {
            queueRef.current = missed.map((line, offset) => ({
              text: line.text,
              translation: line.translation || (missed[offset + 1] ? missed[offset + 1].text : input.translation),
              hasLyrics: true,
            }))
            const pump = () => {
              const item = queueRef.current.shift()
              if (item) {
                setShown(item)
                timerRef.current = setTimeout(pump, 150)
              } else {
                timerRef.current = null
                setShown(inputRef.current)
              }
            }
            pump()
          }
        } else if (timerRef.current === null) {
          setShown(input)
        }
        lastIndexRef.current = index
      }, [input.index, input.text, input.translation, input.hasLyrics, playing])

      React.useEffect(() => () => {
        queueRef.current = []
        if (timerRef.current !== null) clearTimeout(timerRef.current)
      }, [])

      return shown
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

    function SettingsIcon() {
      return h(Svg, { size: 16 },
        h('path', {
          d: 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: '1.9',
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
        h('circle', {
          cx: '12',
          cy: '12',
          r: '3',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: '1.9',
        }),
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

    function useMusicState(pollMs = PANEL_POLL_MS) {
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
          timer = null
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
          if (alive && timer === null) {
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
        let unsubscribe = null
        let subscribedEngine = null
        const watch = { key: '', since: 0, frozen: false, misses: 0 }

        function wake() {
          if (!alive || document.visibilityState === 'hidden') return
          if (timer !== null) { clearTimeout(timer); timer = null }
          sample()
        }

        const sample = () => {
          // The timeout that fired this call has already been consumed; without
          // clearing it the `timer === null` check at the end never re-arms the
          // chain, so the widget freezes whenever the window is hidden and the
          // engine's subscribe callback cannot wake it.
          timer = null
          if (!alive) return
          try {
            const engine = window[PANEL_PLAYER_KEY]
            if (engine !== subscribedEngine && engine !== null && typeof engine === 'object') {
              if (unsubscribe !== null) { try { unsubscribe() } catch { } ; unsubscribe = null }
              subscribedEngine = engine
              if (typeof engine.subscribe === 'function') {
                try {
                  const stop = engine.subscribe(() => { wake() })
                  unsubscribe = typeof stop === 'function' ? stop : null
                } catch { unsubscribe = null }
              }
            }
            const next = readPanelState(engine)
            if (next === null) {
              // Keep the previous state across a few failed reads so one slow
              // snapshot does not make the widget drop to the system source.
              watch.misses += 1
              if (watch.misses >= 8) {
                watch.key = ''
                watch.since = 0
                watch.frozen = false
                setPanel(null)
              }
            } else {
              watch.misses = 0
              const s = next.state
              const key = [s.title, s.artist, s.playing, Number(s.position).toFixed(2)].join('\u0001')
              if (key !== watch.key) {
                watch.key = key
                watch.since = Date.now()
                watch.frozen = false
              } else if (s.playing && s.hasSession && watch.since !== 0 && Date.now() - watch.since > 4000) {
                // The engine keeps reporting the exact same playing frame: its
                // proxy went stale. Flag it so the widget can fall back to the
                // system source until the snapshot moves again.
                watch.frozen = true
              }
              setPanel(watch.frozen ? { ...next, stale: true } : next)
            }
          } catch {
            // Never let one bad sample kill the polling chain.
          }
          if (alive && timer === null) {
            timer = setTimeout(sample, document.visibilityState === 'hidden' ? Math.max(1000, pollMs) : pollMs)
          }
        }

        sample()
        document.addEventListener('visibilitychange', wake)
        return () => {
          alive = false
          clearTimeout(timer)
          document.removeEventListener('visibilitychange', wake)
          if (unsubscribe !== null) { try { unsubscribe() } catch { } }
        }
      }, [pollMs])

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
      const panelUsable = panelAvailable && panel.stale !== true
      const systemPlaying = hostState?.playing === true
      let source = 'system'
      if (mode === 'dsh') {
        source = panelUsable ? 'panel' : 'system'
      } else if (mode === 'auto') {
        source = panelUsable && (panel.state.playing || !systemPlaying) ? 'panel' : 'system'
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
        title: tip(text),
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

    function SettingsPanel({ t, config, onChange, anchor, onClose, floatOpen, onToggleFloat, onShowGuide, onLaunch, onPick, picking, launchStatus }) {
      const [showAbout, setShowAbout] = React.useState(false)
      const width = 340
      const left = Math.min(
        Math.max(8, anchor.right - width),
        Math.max(8, window.innerWidth - width - 8),
      )
      const bottom = Math.max(8, window.innerHeight - anchor.top + 8)
      return ReactDOM.createPortal(h('div', {
        className: 'mw-settings',
        style: { position: 'fixed', left: `${left}px`, bottom: `${bottom}px` },
        role: 'dialog',
        'aria-modal': 'false',
        'aria-label': t('settings'),
      },
        h('div', { className: 'mw-settings-head' },
          h('span', { className: 'mw-settings-title' }, t('settings')),
          h('button', {
            type: 'button',
            className: 'mw-settings-close',
            title: tip(t('close')),
            'aria-label': t('close'),
            onClick: onClose,
          }, '×'),
        ),
        h('div', { className: 'mw-settings-row' },
          h('div', { className: 'mw-settings-copy' },
            h('span', { className: 'mw-settings-label' }, t('swapClicks')),
            h('span', { className: 'mw-settings-hint' }, t('swapClicksHint')),
          ),
          h('button', {
            type: 'button',
            className: `mw-switch${config.swapClicks ? ' is-on' : ''}`,
            role: 'switch',
            'aria-checked': config.swapClicks,
            'aria-label': t('swapClicks'),
            onClick: () => onChange({ swapClicks: !config.swapClicks }),
          }),
        ),
        h('div', { className: 'mw-settings-row' },
          h('div', { className: 'mw-settings-copy' },
            h('span', { className: 'mw-settings-label' }, t('hoverTips')),
            h('span', { className: 'mw-settings-hint' }, t('hoverTipsHint')),
          ),
          h('button', {
            type: 'button',
            className: `mw-switch${config.hideTips ? ' is-on' : ''}`,
            role: 'switch',
            'aria-checked': config.hideTips,
            'aria-label': t('hoverTips'),
            onClick: () => onChange({ hideTips: !config.hideTips }),
          }),
        ),
        h('div', { className: 'mw-settings-row' },
          h('span', { className: 'mw-settings-label' }, t('startupPage')),
          h('select', {
            className: 'mw-settings-select',
            value: config.startupPage,
            'aria-label': t('startupPage'),
            onChange: (event) => onChange({ startupPage: event.target.value }),
          },
            h('option', { value: 'none' }, t('startupNone')),
            h('option', { value: 'home' }, t('startupHome')),
            h('option', { value: 'lyrics' }, t('startupLyrics')),
          ),
        ),
        h('div', { className: 'mw-settings-row' },
          h('span', { className: 'mw-settings-label' }, t('timeDefault')),
          h('select', {
            className: 'mw-settings-select',
            value: config.timeMode,
            'aria-label': t('timeDefault'),
            onChange: (event) => onChange({ timeMode: event.target.value === 'remaining' ? 'remaining' : 'total' }),
          },
            h('option', { value: 'total' }, t('timeTotal')),
            h('option', { value: 'remaining' }, t('timeRemaining')),
          ),
        ),
        h('div', { className: 'mw-settings-stack' },
          h('span', { className: 'mw-settings-label' }, t('localApp')),
          h('span', { className: 'mw-settings-hint' }, t('localAppHint')),
          h('input', {
            className: 'mw-settings-input',
            type: 'text',
            value: config.localAppPath,
            placeholder: t('localAppPlaceholder'),
            maxLength: 1024,
            spellCheck: false,
            'aria-label': t('localApp'),
            onChange: (event) => onChange({ localAppPath: event.target.value }),
          }),
          h('div', { className: 'mw-settings-app-actions' },
            h('button', {
              type: 'button',
              className: 'mw-settings-action mw-settings-pick',
              disabled: picking,
              onClick: onPick,
            }, picking ? t('localAppPicking') : t('localAppPick')),
            h('button', {
              type: 'button',
              className: 'mw-settings-action is-primary mw-settings-launch',
              onClick: onLaunch,
            }, t('localAppLaunch')),
          ),
          launchStatus ? h('div', { className: 'mw-settings-status' }, launchStatus) : null,
        ),
        h('div', { className: 'mw-settings-row' },
          h('span', { className: 'mw-settings-label' }, t('floatingWindow')),
          h('button', {
            type: 'button',
            className: `mw-settings-action${floatOpen ? '' : ' is-primary'}`,
            onClick: onToggleFloat,
          }, floatOpen ? t('closeFloating') : t('floatingWindow')),
        ),
        h('div', { className: 'mw-settings-row' },
          h('span', { className: 'mw-settings-label' }, t('lyricAlign')),
          h('select', {
            className: 'mw-settings-select',
            value: config.lyricAlign,
            'aria-label': t('lyricAlign'),
            onChange: (event) => onChange({ lyricAlign: event.target.value === 'left' || event.target.value === 'right' ? event.target.value : 'center' }),
          },
            h('option', { value: 'left' }, t('lyricAlignLeft')),
            h('option', { value: 'center' }, t('lyricAlignCenter')),
            h('option', { value: 'right' }, t('lyricAlignRight')),
          ),
        ),
        h('div', { className: 'mw-settings-stack mw-calibration' },
          h('span', { className: 'mw-settings-label' }, t('lyricCalibration')),
          h('span', { className: 'mw-settings-hint' }, t('lyricCalibrationHint')),
          h('div', { className: 'mw-cal-row' },
            [-250, -100, -25, -5].map((value) => h('button', {
              key: value,
              type: 'button',
              className: 'mw-cal-btn',
              onClick: () => onChange({ lyricOffset: Math.max(-2000, Math.min(2000, config.lyricOffset + value)) }),
            }, String(value))),
            h('input', {
              className: 'mw-cal-current',
              type: 'number',
              min: -2000,
              max: 2000,
              step: 1,
              value: config.lyricOffset,
              'aria-label': t('lyricCalibration'),
              onChange: (event) => {
                const next = event.target.valueAsNumber
                if (!Number.isFinite(next)) return
                onChange({ lyricOffset: Math.max(-2000, Math.min(2000, Math.round(next))) })
              },
            }),
            [5, 25, 100, 250].map((value) => h('button', {
              key: value,
              type: 'button',
              className: 'mw-cal-btn',
              onClick: () => onChange({ lyricOffset: Math.max(-2000, Math.min(2000, config.lyricOffset + value)) }),
            }, `+${value}`)),
          ),
        ),
        h('div', { className: 'mw-settings-divider' }),
        h('div', { className: 'mw-settings-row' },
          h('span', { className: 'mw-settings-label' }, t('about')),
          h('button', {
            type: 'button',
            className: 'mw-settings-action',
            'aria-expanded': showAbout,
            onClick: () => setShowAbout((value) => !value),
          }, showAbout ? t('close') : t('about')),
        ),
        showAbout
          ? h('div', { className: 'mw-settings-about' },
            h('strong', null, `DSH Music Widget ${VERSION}`),
            h('br'),
            t('guidePanel'),
          )
          : null,
        h('div', { className: 'mw-settings-links' },
          h('button', {
            type: 'button',
            className: 'mw-settings-action',
            onClick: onShowGuide,
          }, t('usageGuide')),
          h('a', {
            className: 'mw-settings-action',
            href: FEEDBACK_URL,
            target: '_blank',
            rel: 'noreferrer',
            title: tip(t('feedbackHint')),
          }, t('feedback')),
        ),
      ), document.body)
    }

    function Guide({ t, onClose }) {
      return ReactDOM.createPortal(h('div', {
        className: 'mw-guide-backdrop',
        role: 'presentation',
        onPointerDown: (event) => {
          if (event.target === event.currentTarget) onClose()
        },
      },
        h('div', {
          className: 'mw-guide',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': t('guideTitle'),
          onPointerDown: (event) => event.stopPropagation(),
        },
          h('h2', null, t('guideTitle')),
          h('p', null, t('guideLead')),
          h('p', { className: 'mw-guide-panel' }, t('guidePanel')),
          h('ul', null,
            h('li', null, t('guideCover')),
            h('li', null, t('guideControls')),
            h('li', null, t('guideBars')),
            h('li', null, t('guideTime')),
          ),
          h('div', { className: 'mw-guide-actions' },
            h('button', {
              type: 'button',
              className: 'mw-guide-primary',
              onClick: onClose,
            }, t('guideStart')),
            h('a', {
              className: 'mw-settings-action',
              href: FEEDBACK_URL,
              target: '_blank',
              rel: 'noreferrer',
            }, t('feedback')),
            h('button', {
              type: 'button',
              className: 'mw-guide-link',
              onClick: onClose,
            }, t('guideDontShow')),
          ),
        ),
      ), document.body)
    }

    function MusicWidget({ ctx, docked = false, floatMode = false, onCloseFloat = null }) {
      const t = useTranslation(ctx)
      const [config, setConfig] = React.useState(() => readConfig())
      const configRef = React.useRef(config)
      configRef.current = config
      const lyricPollMs = lyricPollInterval(config.lyricOffset)
      const music = useMusicState(lyricPollMs)
      const musicRef = React.useRef(music)
      musicRef.current = music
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
      const chorusStartRef = React.useRef(chorusStart)
      chorusStartRef.current = chorusStart
      const [clock, setClock] = React.useState(() => Date.now())
      const lyricPosition = (() => {
        const base = Number(state?.position) || 0
        if (!playing || music.stale || !Number.isFinite(Number(state?.updatedAt))) return base
        return base + Math.max(0, (clock - Number(state.updatedAt)) / 1000)
      })()
      const rawLyrics = useCurrentLyrics(
        music.source,
        state?.onlineProvider || '',
        state?.onlineId || '',
        state?.trackPath || '',
        lyricPosition + (Number(config.lyricOffset) || 0) / 1000,
      )
      const lyrics = useQueuedLyrics(rawLyrics, playing)
      const lyricsRef = React.useRef(lyrics)
      lyricsRef.current = lyrics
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

      hideHoverTips = config.hideTips === true

      React.useEffect(() => {
        if (!config.hideTips) return undefined
        const style = document.createElement('style')
        style.textContent = '[role="tooltip"]{display:none!important}'
        document.head.appendChild(style)
        return () => style.remove()
      }, [config.hideTips])
      const [guideOpen, setGuideOpen] = React.useState(() => !floatMode && !readGuideSeen())
      const [settingsAnchor, setSettingsAnchor] = React.useState(null)
      const [floatOpen, setFloatOpen] = React.useState(false)
      const [position, setPosition] = React.useState(() => readPosition())
      const [dragging, setDragging] = React.useState(false)
      const [coverFailed, setCoverFailed] = React.useState(false)
      const [volumeDraft, setVolumeDraft] = React.useState(null)
      const [muteDraft, setMuteDraft] = React.useState(null)
      const [volumeTarget, setVolumeTarget] = React.useState(null)
      const [seekDraft, setSeekDraft] = React.useState(null)
      const [notice, setNotice] = React.useState('')
      const [showRemaining, setShowRemaining] = React.useState(() => readConfig().timeMode === 'remaining')
      const [seekStep, setSeekStep] = React.useState(10)

      const activeVolumeTarget = volumeTarget === 'panel'
        ? (music.panelAvailable ? 'panel' : 'system')
        : (volumeTarget === 'system' ? 'system' : music.source)
      const volumeState = activeVolumeTarget === 'panel' ? music.panelState : music.systemState
      const volumeReady = volumeState !== null && typeof volumeState?.volume === 'number' && Number.isFinite(volumeState.volume)

      const [localAppStatus, setLocalAppStatus] = React.useState('')
      const [pickingLocalApp, setPickingLocalApp] = React.useState(false)

      const updateConfig = (patch) => {
        setConfig((previous) => {
          const next = { ...previous, ...patch }
          saveConfig(next)
          return next
        })
      }

      const pickLocalApp = async () => {
        setPickingLocalApp(true)
        try {
          const response = await fetch('/music-widget/pick-app', { method: 'POST' })
          let payload = null
          try { payload = await response.json() } catch { payload = null }
          if (!response.ok || payload?.ok !== true) {
            throw new Error(payload?.error?.message || `HTTP ${response.status}`)
          }
          if (payload.path) {
            updateConfig({ localAppPath: payload.path })
            setLocalAppStatus(t('localAppSelected'))
          }
        } catch (error) {
          setLocalAppStatus(`${t('localAppFailed')}: ${error instanceof Error ? error.message : String(error)}`)
        } finally {
          setPickingLocalApp(false)
        }
      }

      const launchLocalApp = async () => {
        const target = String(config.localAppPath || '').trim()
        if (!target) {
          setLocalAppStatus(t('localAppEmpty'))
          return
        }
        setLocalAppStatus(t('localAppStarting'))
        try {
          const response = await fetch('/music-widget/launch-app', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ path: target }),
          })
          let payload = null
          try { payload = await response.json() } catch { payload = null }
          if (!response.ok || payload?.ok !== true) {
            throw new Error(payload?.error?.message || `HTTP ${response.status}`)
          }
          setLocalAppStatus(t('localAppStarted'))
        } catch (error) {
          setLocalAppStatus(`${t('localAppFailed')}: ${error instanceof Error ? error.message : String(error)}`)
        }
      }

      React.useEffect(() => {
        setShowRemaining(config.timeMode === 'remaining')
      }, [config.timeMode])

      const rootRef = React.useRef(null)
      const dragRef = React.useRef(null)
      const positionRef = React.useRef(position)
      const seekRef = React.useRef(null)
      const volumeTimerRef = React.useRef(null)
      const volumeSentRef = React.useRef(0)
      const volumeDraftTimerRef = React.useRef(null)
      const draftClearTimerRef = React.useRef(null)
      const lyricsTimerRef = React.useRef(null)
      const settingsButtonRef = React.useRef(null)
      const floatRef = React.useRef(null)
      const floatPushRef = React.useRef(null)
      const startupAppliedRef = React.useRef(false)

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

      const relayRef = React.useRef(null)
      relayRef.current = { postCommand, activeVolumeTarget, source: music.source }

      React.useEffect(() => {
        if (floatMode) return undefined
        let alive = true
        const push = () => {
          const m = musicRef.current
          const state = m?.state
          if (!m || !state) return
          const nowMs = Date.now()
          // Send the position the sidebar is showing right now (base frame +
          // elapsed since updatedAt), plus clockAt so the native window can keep
          // interpolating between pushes instead of waiting for the next tick.
          let position = Math.max(0, Number(state.position) || 0)
          const updatedAt = Number(state.updatedAt)
          if (state.playing === true && m.stale !== true && Number.isFinite(updatedAt)) {
            position += Math.max(0, (nowMs - updatedAt) / 1000)
            if (Number(state.duration) > 0) position = Math.min(Number(state.duration), position)
          }
          void fetch('/music-widget/float/sync', {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            cache: 'no-store',
            body: JSON.stringify({
              hasSession: state.hasSession,
              title: state.title,
              artist: state.artist,
              album: state.album,
              playing: state.playing,
              position,
              clockAt: nowMs,
              duration: state.duration,
              volume: state.volume,
              muted: state.muted,
              coverUrl: state.coverUrl || '',
              source: m.source,
              chorusStart: chorusStartRef.current,
              lyricOffset: Number(configRef.current.lyricOffset) || 0,
              lyricAlign: configRef.current.lyricAlign || 'center',
              lyricText: lyricsRef.current.text || '',
              lyricTranslation: lyricsRef.current.translation || '',
              hasLyrics: lyricsRef.current.hasLyrics === true,
            }),
          }).catch(() => { })
        }
        const poll = async () => {
          try {
            const response = await fetch('/music-widget/float/commands', { cache: 'no-store' })
            if (!response.ok) return
            const payload = await response.json()
            for (const item of payload?.commands || []) {
              const relay = relayRef.current
              if (!alive || !relay) continue
              if (item.action === 'lyric-offset') {
                const next = Number(item.value)
                if (Number.isFinite(next)) {
                  setConfig((previous) => {
                    const value = Math.max(-2000, Math.min(2000, Math.round(next)))
                    if (previous.lyricOffset === value) return previous
                    const updated = { ...previous, lyricOffset: value }
                    saveConfig(updated)
                    return updated
                  })
                }
                continue
              }
              const target = item.action === 'volume' || item.action === 'mute'
                ? relay.activeVolumeTarget
                : relay.source
              void relay.postCommand(item.action, item.value, true, target)
            }
          } catch { }
        }
        floatPushRef.current = push
        const syncTimer = setInterval(push, lyricPollMs)
        const commandTimer = setInterval(poll, 420)
        push()
        return () => {
          alive = false
          floatPushRef.current = null
          clearInterval(syncTimer)
          clearInterval(commandTimer)
        }
      }, [floatMode, lyricPollMs])

      React.useEffect(() => {
        if (floatMode) return undefined
        // 歌词行切换不等待 500ms 轮询：客户端位置已按 updatedAt 插值到 100ms，
        // 行一变就立刻把最新状态推给原生悬浮窗，避免快歌在两拍之间被吞掉。
        const timer = setTimeout(() => {
          if (floatPushRef.current !== null) floatPushRef.current()
        }, 30)
        return () => clearTimeout(timer)
      }, [floatMode, lyrics.text, lyrics.translation, lyrics.hasLyrics, config.lyricAlign])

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

      const checkFloatOpen = async () => {
        try {
          const response = await fetch('/music-widget/float/status', { cache: 'no-store' })
          if (!response.ok) return null
          const payload = await response.json()
          return payload && payload.ok ? Boolean(payload.open) : null
        } catch {
          return null
        }
      }

      const closeFloatingWindow = async () => {
        try {
          await fetch('/music-widget/float/close', { method: 'POST' })
        } catch { }
        disposeFloat(true)
        setFloatOpen(false)
        setSettingsAnchor(null)
      }

      const disposeFloat = React.useCallback((closeWindow = true) => {
        const current = floatRef.current
        if (current === null) return
        floatRef.current = null
        try { current.unmount() } catch { }
        if (closeWindow) {
          try { current.win.close() } catch { }
        }
        setFloatOpen(false)
      }, [])

      const openFloatingWindow = async () => {
        if (floatRef.current !== null) {
          try { floatRef.current.win.focus() } catch { }
          return
        }
        // Preferred path: the host opens a real detached Edge app window and
        // relays state/commands (Electron blocks window.open for app URLs).
        try {
          const response = await fetch('/music-widget/float/open', { method: 'POST' })
          if (response.ok) {
            setFloatOpen(true)
            setSettingsAnchor(null)
            setNotice(t('floatingOpen'))
            return
          }
        } catch { }
        let win = null
        let lastError = null
        if (window.documentPictureInPicture && typeof window.documentPictureInPicture.requestWindow === 'function') {
          try {
            win = await window.documentPictureInPicture.requestWindow({ width: 380, height: 210 })
          } catch (error) {
            lastError = error
          }
        }
        if (win === null) {
          try {
            win = window.open('', 'dsh-music-widget-float', 'popup=yes,width=380,height=210,resizable=yes')
          } catch (error) {
            lastError = error
          }
        }
        if (win === null) {
          const detail = lastError && lastError.message ? `：${lastError.message}` : ''
          setNotice(t('floatingUnavailable') + detail)
          return
        }
        try {
          const doc = win.document
          doc.title = 'DSH Music Widget'
          doc.documentElement.style.background = '#0e1017'
          for (const node of Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))) {
            doc.head.appendChild(node.cloneNode(true))
          }
          doc.body.innerHTML = ''
          doc.body.style.cssText = 'margin:0;padding:0;overflow:hidden;background:#0e1017;'
          const container = doc.createElement('div')
          container.style.cssText = 'width:100vw;height:100vh;display:flex;align-items:center;justify-content:center;padding:6px;box-sizing:border-box;'
          doc.body.appendChild(container)
          const node = h(MusicWidget, {
            ctx,
            floatMode: true,
            onCloseFloat: () => disposeFloat(true),
          })
          let unmount
          if (typeof ReactDOM.createRoot === 'function') {
            const root = ReactDOM.createRoot(container)
            root.render(node)
            unmount = () => root.unmount()
          } else {
            ReactDOM.render(node, container)
            unmount = () => ReactDOM.unmountComponentAtNode(container)
          }
          floatRef.current = { win, unmount }
          win.addEventListener('pagehide', () => disposeFloat(false), { once: true })
          setFloatOpen(true)
          setSettingsAnchor(null)
          setNotice(t('floatingOpen'))
        } catch {
          try { win.close() } catch { }
          setNotice(t('floatingUnavailable'))
        }
      }

      const dismissGuide = () => {
        markGuideSeen()
        setGuideOpen(false)
      }

      React.useEffect(() => {
        if (settingsAnchor === null) return undefined
        const onPointerDown = (event) => {
          const target = event.target
          if (target instanceof Element && (target.closest('.mw-settings') || target.closest('.mw-settings-button'))) return
          setSettingsAnchor(null)
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') setSettingsAnchor(null)
        }
        document.addEventListener('pointerdown', onPointerDown)
        document.addEventListener('keydown', onKeyDown)
        return () => {
          document.removeEventListener('pointerdown', onPointerDown)
          document.removeEventListener('keydown', onKeyDown)
        }
      }, [settingsAnchor])

      React.useEffect(() => {
        if (settingsAnchor === null) return undefined
        let alive = true
        const refresh = async () => {
          const open = await checkFloatOpen()
          if (alive && open !== null) setFloatOpen(open)
        }
        void refresh()
        const timer = setInterval(refresh, 1600)
        return () => {
          alive = false
          clearInterval(timer)
        }
      }, [settingsAnchor])

      React.useEffect(() => {
        if (floatMode || guideOpen || startupAppliedRef.current) return undefined
        startupAppliedRef.current = true
        if (config.startupPage === 'none') return undefined
        const key = `dsh-music-widget.startup.${config.startupPage}`
        try {
          if (window.sessionStorage.getItem(key) === '1') return undefined
          window.sessionStorage.setItem(key, '1')
        } catch {
          // Session storage is optional.
        }
        const timer = setTimeout(() => {
          if (config.startupPage === 'lyrics') openLyrics()
          else openPanelHome()
        }, 1400)
        return () => clearTimeout(timer)
      }, [guideOpen, floatMode, config.startupPage])

      React.useEffect(() => () => disposeFloat(true), [disposeFloat])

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

      const rootStyle = (docked || floatMode)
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
          className: `mw-root${docked ? ' is-docked' : ''}${floatMode ? ' is-float' : ''}${dragging ? ' is-dragging' : ''}`,
          style: rootStyle,
        },
          floatMode
            ? h('button', {
              type: 'button',
              className: 'mw-button mw-float-close',
              title: tip(t('close')),
              'aria-label': t('close'),
              onClick: () => { if (onCloseFloat !== null) onCloseFloat() },
            }, '×')
            : null,
          notice !== '' ? h('div', { className: 'mw-notice', role: 'status' }, notice) : null,
          h('div', {
            className: 'mw-main',
            title: tip(docked ? undefined : t('dragHint')),
            onPointerDown: beginDrag,
            onPointerMove: moveDrag,
            onPointerUp: endDrag,
            onPointerCancel: endDrag,
          },
            h('button', {
              type: 'button',
              className: 'mw-cover',
              title: tip(`${config.swapClicks ? t('openPanelHome') : t('openLyrics')} / ${config.swapClicks ? t('openLyrics') : t('openPanelHome')} · ${title}`),
              'aria-label': config.swapClicks ? t('openPanelHome') : t('openLyrics'),
              onClick: config.swapClicks ? openPanelHome : openLyrics,
              onContextMenu: (event) => {
                event.preventDefault()
                if (config.swapClicks) openLyrics()
                else openPanelHome()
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
                  title: tip(t('previous')),
                  'aria-label': t('previous'),
                  disabled: !canPrev,
                  onClick: () => { void postCommand('prev') },
                }, h(PreviousIcon)),
                h('button', {
                  type: 'button',
                  className: 'mw-button mw-play',
                  title: tip(playing ? t('pause') : t('play')),
                  'aria-label': playing ? t('pause') : t('play'),
                  disabled: !canToggle,
                  onClick: () => { void postCommand('toggle') },
                }, playing ? h(PauseIcon) : h(PlayIcon)),
                h('button', {
                  type: 'button',
                  className: 'mw-button',
                  title: tip(t('next')),
                  'aria-label': t('next'),
                  disabled: !canNext,
                  onClick: () => { void postCommand('next') },
                }, h(NextIcon)),
                h('button', {
                  type: 'button',
                  ref: settingsButtonRef,
                  className: 'mw-button mw-settings-button',
                  title: tip(t('settings')),
                  'aria-label': t('settings'),
                  'aria-expanded': settingsAnchor !== null,
                  onClick: (event) => {
                    const rect = event.currentTarget.getBoundingClientRect()
                    setSettingsAnchor((current) => current === null ? { top: rect.top, right: rect.right } : null)
                  },
                }, h(SettingsIcon)),
                music.panelAvailable
                  ? h('div', {
                    className: 'mw-mode',
                    role: 'group',
                    'aria-label': t('panelPlayer'),
                  },
                    h('button', {
                      type: 'button',
                      className: `mw-mode-btn${music.mode === 'system' ? ' is-active' : ''}`,
                      title: tip(t('systemPlayer')),
                      'aria-label': t('systemPlayer'),
                      'aria-pressed': music.mode === 'system',
                      onClick: () => switchMode('sys'),
                    }, 'SYS'),
                    h('button', {
                      type: 'button',
                      className: `mw-mode-btn${music.mode === 'panel' ? ' is-active' : ''}`,
                      title: tip(t('panelPlayer')),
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
              title: tip(`${muted ? t('unmute') : t('mute')} · ${activeVolumeTarget === 'panel' ? t('panelVolume') : t('systemVolume')}`),
              'aria-label': muted ? t('unmute') : t('mute'),
              'aria-pressed': muted,
              'data-volume-target': activeVolumeTarget,
              disabled: !volumeReady,
              onClick: (event) => {
                if (config.swapClicks) cycleVolumeTarget(event)
                else toggleMute()
              },
              onContextMenu: (event) => {
                if (config.swapClicks) {
                  event.preventDefault()
                  toggleMute()
                } else {
                  cycleVolumeTarget(event)
                }
              },
            }, h(SpeakerIcon, { muted })),
            h('div', { className: 'mw-slider', title: tip(`${t('volume')} ${Math.round(volumePercent)}% · ${activeVolumeTarget === 'panel' ? t('panelVolume') : t('systemVolume')}`) },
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
            h('span', {
              className: 'mw-volume-value',
              title: tip(`${t('volumeValue')} ${Math.round(volumePercent)}%`),
              'aria-label': `${t('volumeValue')} ${Math.round(volumePercent)}%`,
            }, `${Math.round(volumePercent)}`),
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
                title: tip(`${t('seekBack')} ${seekStep} ${t('seconds')}`),
                'aria-label': `${t('seekBack')} ${seekStep} ${t('seconds')}`,
                onClick: () => nudge(-seekStep),
              }, '←'),
              [5, 10, 30].map((seconds) => h('button', {
                key: seconds,
                type: 'button',
                className: `mw-step${seekStep === seconds ? ' is-active' : ''}`,
                'aria-pressed': seekStep === seconds,
                title: tip(`${seconds} ${t('seconds')}`),
                onClick: () => setSeekStep(seconds),
              }, String(seconds))),
              h('button', {
                type: 'button',
                className: 'mw-adjust-btn',
                disabled: !canSeek,
                title: tip(`${t('seekForward')} ${seekStep} ${t('seconds')}`),
                'aria-label': `${t('seekForward')} ${seekStep} ${t('seconds')}`,
                onClick: () => nudge(seekStep),
              }, '→'),
            ),
            h('button', {
              type: 'button',
              className: 'mw-time is-total mw-time-btn',
              disabled: !(duration > 0),
              title: tip(showRemaining ? t('showTotal') : t('showRemaining')),
              'aria-label': showRemaining ? t('showTotal') : t('showRemaining'),
              onClick: () => setShowRemaining((value) => !value),
            }, totalTime),
          ),
          h('div', { className: 'mw-progress-wrap' },
            h('div', { className: 'mw-progress' },
            h('div', { className: 'mw-slider', title: tip(`${t('progress')} ${formatTime(currentPosition)} / ${formatTime(duration)}`) },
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
                title: tip(`${t('chorusMarker')} · ${formatTime(chorusStart)}`),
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
        settingsAnchor !== null
          ? h(SettingsPanel, {
            t,
            config,
            anchor: settingsAnchor,
            onChange: updateConfig,
            onClose: () => setSettingsAnchor(null),
            floatOpen,
            onToggleFloat: async () => {
              if (floatOpen) {
                const open = await checkFloatOpen()
                if (open === false) {
                  setFloatOpen(false)
                  return
                }
                await closeFloatingWindow()
                return
              }
              await openFloatingWindow()
            },
            onLaunch: launchLocalApp,
            onPick: pickLocalApp,
            picking: pickingLocalApp,
            launchStatus: localAppStatus,
            onShowGuide: () => {
              setSettingsAnchor(null)
              setGuideOpen(true)
            },
          })
          : null,
        guideOpen ? h(Guide, { t, onClose: dismissGuide }) : null,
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
