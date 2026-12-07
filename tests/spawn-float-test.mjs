import { spawn } from 'node:child_process'
const exe = 'new URL('../plugin/float-window.exe', import.meta.url)'
const child = spawn(exe, ['-Url', 'http://127.0.0.1:8099/music-widget/float?token=test'], {
  detached: true, stdio: 'ignore',
})
child.unref()
console.log(child.pid)

