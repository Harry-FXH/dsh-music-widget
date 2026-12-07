const { app, BrowserWindow } = require('electron')
const url = process.argv[2] || 'about:blank'
app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 400,
    height: 260,
    frame: false,
    backgroundColor: '#0b0d14',
    alwaysOnTop: true,
    resizable: true,
    webPreferences: { contextIsolation: true },
  })
  win.setAlwaysOnTop(true, 'screen-saver')
  win.loadURL(url)
})
app.on('window-all-closed', () => app.quit())
