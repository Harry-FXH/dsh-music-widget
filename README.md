# DSH Music Widget

DeepSeek Harness 侧边栏的 Windows 音乐控件。停靠在左侧工作区底部，跟随系统媒体会话，或在安装 `dsh-music-panel` 后直接控制面板播放器。

全透明、无卡片、无毛玻璃底纹；不遮挡工作区列表，侧边栏折叠时自动隐藏。

**侧边栏主界面**

![侧边栏预览](preview.png)

**独立悬浮窗**

![悬浮窗预览](preview-float.png)

当前版本：`1.8.47`

## 功能

### 播放与音源

- 上一首 / 播放暂停 / 下一首。
- 自动优先跟随 `dsh-music-panel`；面板没有可播放曲目时回退到 Windows 系统媒体会话（GSMTC）。
- `SYS / DSH` 手动切换控制目标：SYS 调系统播放器，DSH 调面板播放器。
- 音量条、静音、可拖动进度条；右侧实时显示音量百分比。
- 点击总时长可在“总时长 / 剩余时间”之间切换。
- `← 5 10 30 →` 步进调整播放位置，10 秒为默认选中项。
- 面板能返回高潮时间时，进度条下方显示蓝色三角标；点击直接跳到高潮。

### 侧边栏布局

- 控件插入侧边栏底部的 footer 区域，为自身预留高度，工作区列表只滚动自己的内容。
- 顶部工作区导航固定，不会跟着列表一起滚走。
- 全透明背景；文字白色带细描边，进度/音量未播放部分为浅灰色。
- 长歌名、歌手名慢速滚动，到末尾停留 3 秒后反向滚回；点击文字重播。
- 封面约 88px，可跟随侧边栏宽度自适应。

### 歌词

- 安装并启用 `dsh-music-panel` 后，点击封面打开面板的歌词/正在播放页。
- 右键封面回到面板音乐主页。
- 原生悬浮窗内同步显示当前歌词和翻译；短句居中，长句单向滚动，翻译字号略小。
- 悬浮窗控制栏新增“词”开关：激活为蓝色，关闭为白色；激活才显示歌词与校准区，SYS 模式下自动隐藏。
- 歌词支持靠左 / 居中 / 靠右三种对齐，设置中即时生效。
- 无翻译时小字显示下一句；句末空档直接顶下一句，避免黑屏；极快歌词会补最多两行队列。
- 歌词区只在有歌词且开关激活时展开，否则保持紧凑高度。

### 独立悬浮窗

- 设置中可打开“独立悬浮窗”，窗口脱离 DSH 存在，并保持置顶，不占用任务栏。
- 原生 WinForms 窗口，无控制台黑框，可跨显示器拖动。
- 支持播放控制、音量、进度、SYS/DSH 切换、高潮标记和歌词。
- “词”按钮右侧的“透”按钮可进入透明模式：整个窗口（含封面）降到 50% 不透明度、鼠标点击穿透不挡下层窗口，所有元素保留；再点一次“透”或右上角的 ↺ 恢复实心显示。悬浮窗不再显示任何悬停提示。
- 悬浮窗会记住上次拖动后的位置（多显示器自动按屏幕范围校正），下次打开回到原处。
- 右上角关闭后，可从侧边栏设置重新打开。

### 设置

点击下一首右侧的齿轮按钮：

- 关于 / 当前版本。
- 左右键操作反转。
- 启动时的默认页。
- 时间后项默认显示“总时长”或“剩余时间”。
- 悬浮窗歌词校准：以毫秒为单位提前/延后歌词，支持 -250 / -100 / -25 / -5 / +5 / +25 / +100 / +250 调整值。
- 显示 / 关闭悬浮窗。
- 隐藏悬停提示。
- 本地应用：可手动填写 exe 完整路径，或点“选择文件”从系统对话框选取；路径输入即保存，并可在下方一键启动。
- 使用说明入口。
- 提交反馈（跳转 GitHub Issues）。

首次安装会显示一次使用说明，之后可从设置重新打开。

## 环境要求

- Windows 10 / 11
- DeepSeek Harness 桌面版
- Windows PowerShell 5.1
- 系统媒体回退需要播放器发布 Windows 媒体会话
- 可选：`dsh-music-panel`，用于 DSH 播放器、歌词和高潮标记

## 安装

1. 下载 [最新安装包](https://github.com/Harry-FXH/dsh-music-widget/raw/main/dist/dsh-music-widget-1.8.47.zip)，或从 [Releases](https://github.com/Harry-FXH/dsh-music-widget/releases) 选择版本。
2. 解压整个 zip。
3. 双击 `install.cmd`，或右键 `install.ps1` 选择“使用 PowerShell 运行”。
4. 完全退出并重新启动 DeepSeek Harness。
5. 侧边栏底部出现控件即安装完成。

安装脚本会：

- 定位 `%USERPROFILE%\.dsh\profiles\desktop`；
- 把插件复制到 `%LOCALAPPDATA%\dsh-music-widget-plugin`；
- 在 profile 的 `node_modules\@local` 下建立目录联接；
- 更新 profile 的 `package.json`，登记 `@local/dsh-music-widget` bundle。

### 更新

下载新 zip，重新运行 `install.cmd`，然后完全重启 DSH。配置保存在浏览器 localStorage，更新不会清除设置。

### 卸载

运行 `uninstall.ps1`，然后重启 DSH。脚本会移除 profile 中的依赖、bundle 登记、目录联接和 `%LOCALAPPDATA%\dsh-music-widget-plugin`。

## 使用说明

### 鼠标操作

| 操作 | 功能 |
| --- | --- |
| 左键播放按钮 | 播放 / 暂停 |
| 左键封面 | 打开歌词页 |
| 右键封面 | 回到面板音乐主页 |
| 左键扬声器 | 静音 / 恢复 |
| 右键扬声器 | 切换系统音量 / 插件音量（面板曲目可用时） |
| 左键总时长 | 总时长 / 剩余时间切换 |
| 点击高潮三角 | 跳到高潮位置 |

### 悬浮窗

设置 → 显示悬浮窗。悬浮窗是独立原生窗口，关闭 DSH 后仍可存在；关闭悬浮窗不会退出 DSH。若系统禁止置顶，窗口仍可手动拖动到其他窗口上方。

### 歌词

歌词来自 `dsh-music-panel`：

- 在线曲目：`/music/online/lyric`
- 本地曲目：`/music/lyrics`
- 高潮时间：`/music/online/chorus`

没有安装面板，或当前曲目没有歌词时，悬浮窗保持无歌词的紧凑布局。

## 目录结构

```text
dsh-music-widget/
├─ plugin/                运行时插件
│  ├─ client.js           侧边栏 UI、播放器适配、歌词、设置
│  ├─ index.js             DSH host 路由、helper 生命周期
│  ├─ helper.ps1          GSMTC / CoreAudio 系统媒体桥
│  ├─ float.js            悬浮窗状态与命令中转
│  ├─ float-window.ps1    原生 WinForms 悬浮窗
│  ├─ float-window.exe    编译后的无控制台悬浮窗
│  ├─ float.html          旧版 Web 悬浮页
│  ├─ locale/             中英文文案
│  └─ docs/               细节文档
├─ package/               打包/安装脚本与发布说明
├─ tests/                 适配器测试、mock 面板、调试脚本
├─ dist/                  历史安装包
├─ install.ps1            安装
├─ install.cmd            双击安装入口
├─ uninstall.ps1          卸载
├─ preview.png            侧边栏预览
├─ preview-float.png      悬浮窗预览
├─ USAGE.md               中文使用说明
└─ README.md
```

## 开发

插件使用 DSH 的 host/client bundle 结构，修改 `plugin/` 后不需要前端构建：

1. 修改 `plugin/client.js`、`plugin/index.js` 或 `plugin/float.js`。
2. 在 DSH 插件管理中关闭再启用 `@local/dsh-music-widget`，或重启 DSH。
3. 修改原生悬浮窗后重新编译 `float-window.exe`。

编译原生悬浮窗（需要 `ps2exe`）：

```powershell
Import-Module "$HOME\Documents\WindowsPowerShell\Modules\ps2exe\1.0.18\ps2exe.psd1" -Force
Invoke-ps2exe `
  -inputFile ".\plugin\float-window.ps1" `
  -outputFile ".\plugin\float-window.exe" `
  -noConsole -x64
```

打包：

```powershell
powershell -ExecutionPolicy Bypass -File .\package\build.ps1
```

产物写入 `dist/dsh-music-widget-<version>.zip`。

测试：

```powershell
node .\tests\panel-adapter.test.cjs
```

`tests/mock_float.py` 提供悬浮窗的本地 mock 状态，便于在没有播放器时调试原生界面。

## 常见问题

**侧边栏没有控件？**

确认 DSH 已完全重启；在插件管理里关闭再启用 `@local/dsh-music-widget`；检查 profile 的 `package.json` 是否包含该 bundle。

**SYS 没有反应？**

系统播放器必须发布 Windows 媒体会话；部分网页播放器、老版本播放器不发布 GSMTC，此时请使用 DSH 模式或 `dsh-music-panel`。

**没有歌词或高潮标记？**

歌词和高潮来自 `dsh-music-panel`，需要面板已启用、当前曲目来自面板，并且在线接口返回了对应数据。

**悬浮窗没有置顶？**

悬浮窗使用原生 WinForms TopMost；若被系统策略或其它置顶工具覆盖，先关闭其它置顶工具再重开悬浮窗。

**安装脚本被 PowerShell 拦截？**

右键 `install.ps1` → “使用 PowerShell 运行”，或在当前目录执行：

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

## 反馈

- [GitHub Issues](https://github.com/Harry-FXH/dsh-music-widget/issues)
- [项目主页](https://github.com/Harry-FXH/dsh-music-widget)

提交问题时请附上 DSH 版本、Windows 版本、是否安装 `dsh-music-panel`，以及复现步骤。
