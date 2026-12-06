# DSH Music Widget

[DeepSeek Harness](https://github.com/deepseek-ai) 的 Windows 侧边栏音乐控件。它停靠在左侧工作区底部，不遮挡工作区列表，也不会绘制卡片或毛玻璃底纹。

![预览](preview.png)

## 功能

- 自动跟随 `dsh-music-panel`；没有面板曲目时回退到 Windows 系统媒体会话。
- `SYS / DSH` 切换：SYS 控制系统播放器，DSH 控制音乐面板。
- 上一首、播放/暂停、下一首，封面点击打开歌词页，右键封面回到面板主页。
- 音量条与可拖动进度条；左键扬声器静音，右键在系统音量 / 插件音量之间切换，右侧实时显示音量值。
- 下一首右侧的设置按钮：关于/版本、左右键反转、启动默认页、时间默认状态、悬浮窗、使用说明和反馈入口。
- 可开启独立的 Edge 应用悬浮窗，窗口可移出 DSH、跨显示器使用；首次安装显示使用说明，并可从设置重新打开。
- 高潮标记：面板能返回高潮时间时，进度条下方显示蓝色三角标，点击直接跳到高潮。
- 时间区支持点击总时长切换为剩余时间，以及 5 / 10 / 30 秒步进调整。
- 长标题慢滚到末尾，停留 3 秒后反向滚回；点击文字可重播。
- 工作区列表只滚动自身内容，顶部导航固定；控件折叠侧栏时自动隐藏。
- 全透明，无底纹；文字为白色并带细描边，未播放部分为浅灰色。

## 安装

1. 下载 [dsh-music-widget-1.8.0.zip](https://github.com/Harry-FXH/dsh-music-widget/raw/main/dist/dsh-music-widget-1.8.0.zip)（也可以在 [Releases](https://github.com/Harry-FXH/dsh-music-widget/releases) 查看版本说明）。
2. 解压后双击 `install.cmd`，或右键 `install.ps1` 选择“使用 PowerShell 运行”。
3. 完全退出并重新启动 DeepSeek Harness。
4. 在侧边栏底部看到控件即安装完成。

安装脚本会自动定位 `%USERPROFILE%\.dsh\profiles\desktop`，把插件复制到 `%LOCALAPPDATA%\dsh-music-widget-plugin`，建立目录联接并更新 profile 的 `package.json`。卸载运行 `uninstall.ps1`。

更详细的安装、更新和常见问题见 [使用说明](使用说明.md)。

## 环境要求

- Windows 10 / 11
- DeepSeek Harness 桌面版
- Windows PowerShell 5.1
- 系统媒体回退需要播放器发布 Windows 媒体会话；`dsh-music-panel` 为可选增强

## 目录

```text
plugin/          插件源码（client.js、index.js、helper.ps1、locale、docs）
install.ps1      安装脚本
install.cmd      双击安装入口
uninstall.ps1    卸载脚本
preview.png      界面预览
使用说明.md       中文使用说明
```

## 开发

插件使用 DSH 的 host/client bundle 结构，无需构建步骤。修改 `plugin/` 后，在 DSH 中重新启用 `@local/dsh-music-widget` 即可加载。

- 面板集成读取同一窗口的 `window.__dshMusicPlayer`。
- 系统媒体回退由常驻 PowerShell 辅助进程通过 WinRT GSMTC 和 CoreAudio 提供。
- 面板高潮时间来自 `dsh-music-panel` 的 `/music/online/chorus` 接口。

## 开发看板

[DSH Music Control · Project](https://github.com/users/Harry-FXH/projects/1/views/1)
