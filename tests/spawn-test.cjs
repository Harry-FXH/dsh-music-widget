const { spawn } = require('child_process');
const ps = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
const script = 'new URL('../plugin/float-window.ps1', import.meta.url)';
const url = 'http://127.0.0.1:17884/music-widget/float?token=ffddc2397d9a6f3c8986f92d69b0bb2045fa';
const c = spawn(ps, ['-NoLogo','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',script,'-Url',url], {detached:true,stdio:'ignore',windowsHide:true});
c.on('exit',(code,sig)=>console.log('exit',code,sig));
c.unref();
setTimeout(()=>process.exit(0),2000);
