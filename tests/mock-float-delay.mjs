import { createServer } from 'node:http'
const state = {
  hasSession: true, playing: false, title: 'Spinner Test', artist: 'Local mock',
  duration: 203, position: 16, volume: 0.34, muted: true, source: 'panel'
}
createServer((req, res) => {
  if (req.method === 'POST') console.log('POST start', Date.now())
  if (req.method === 'POST' && req.url.startsWith('/music-widget/float/command')) {
    setTimeout(() => {
      console.log('POST end', Date.now())
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ ok: true }))
    }, 10000)
    return
  }
  res.writeHead(200, { 'content-type': 'application/json' })
  res.end(JSON.stringify({ ok: true, state }))
}).listen(8099, '127.0.0.1', () => console.log('mock ready'))
