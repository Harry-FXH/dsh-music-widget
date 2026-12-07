const { spawn } = require('child_process');
const script = 'new URL('../plugin/float-window.ps1', import.meta.url)';
const url = 'http://127.0.0.1:17884/music-widget/float?token=ffddc2397d9a6f3c8986f92d69b0bb2045fa';
const c = spawn('cmd.exe', ['/c','start','','powershell.exe','-NoProfile','-ExecutionPolicy','Bypass','-File',script,'-Url',url], {detached:true,stdio:'ignore',windowsHide:true});
c.on('exit',(code)=>console.log('cmd exit',code)); c.unref();
setTimeout(()=>process.exit(0),1500);
