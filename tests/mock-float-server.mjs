import { createServer } from 'node:http'
const body = JSON.stringify({ ok: true, state: { hasSession: false, title: 'Test', artist: 'Console check', duration: 0, position: 0, volume: 0.34, muted: true } })
createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'application/json' })
  res.end(body)
}).listen(8099, '127.0.0.1', () => console.log('mock ready'))
