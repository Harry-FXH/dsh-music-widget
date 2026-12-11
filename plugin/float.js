/**
 * Detached mini-player for the DSH music widget.
 *
 * The widget itself lives inside the DSH renderer, where Electron does not
 * allow a second native window. This module serves a tiny standalone page and
 * relays state/commands between that page and the authenticated widget:
 *   widget -> POST /sync      (latest merged state)
 *   float  -> POST /command   (button/slider action)
 *   widget -> GET  /commands  (drain actions)
 *   float  -> GET  /state     (latest state)
 *
 * The page is opened in a native always-on-top WinForms window by /open.
 * It has a per-process bearer token so no other local page can drive it.
 */
import { spawn, execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { readFileSync, statSync, createReadStream } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const PAGE = join(HERE, 'float.html')
const WINDOW_EXE = join(HERE, 'float-window.exe')
const TOKEN = randomBytes(18).toString('hex')
const ACTIONS = new Set(['prev', 'next', 'toggle', 'seek', 'volume', 'mute', 'lyric-offset'])
const MAX_BODY = 65536

function dataDir() {
  const base = process.env.LOCALAPPDATA || process.env.APPDATA || tmpdir()
  return join(base, 'dsh-music-widget')
}

function sendJson(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
  })
  res.end(body)
}

function readBody(req, limit = MAX_BODY) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) {
        reject(new Error('body too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function authorize(ctx, req, res) {
  const admission = ctx.connection.admit(req)
  if ('rejection' in admission) {
    res.writeHead(admission.rejection)
    res.end('unauthorized')
    return false
  }
  return true
}

function tokenOk(url) {
  return url.searchParams.get('token') === TOKEN
}

function powershellPath() {
  const root = process.env.SystemRoot || process.env.windir || 'C:\\Windows'
  return join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
}

function isFloatRunning() {
  try {
    const out = execFileSync('tasklist.exe', [
      '/FI', 'IMAGENAME eq float-window.exe', '/NH',
    ], { encoding: 'utf8', windowsHide: true, timeout: 3000 })
    return /float-window\.exe/i.test(out)
  } catch {
    return false
  }
}

function killFloat() {
  try {
    execFileSync(powershellPath(), ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', [
      "Get-Process float-window -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue;",
      "$p = Get-CimInstance Win32_Process -Filter \"Name='powershell.exe'\" | " +
      "Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -like '*float-window.ps1*' };",
      "$p | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }",
    ].join(' ')], { stdio: 'ignore', windowsHide: true, timeout: 5000 })
  } catch { }
}

export function registerFloat(ctx) {
  let latest = null
  let latestAt = 0
  let seq = 0
  let floatProc = null
  const queue = []

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/music-widget/float',
    handler: async (req, res) => {
      if (req.method !== 'GET') { res.writeHead(405); res.end(); return }
      const url = new URL(req.url || '/', 'http://localhost')
      if (!tokenOk(url)) { res.writeHead(403); res.end('forbidden'); return }
      let html
      try { html = readFileSync(PAGE) } catch { res.writeHead(500); res.end('missing float page'); return }
      res.writeHead(200, {
        'content-type': 'text/html; charset=utf-8',
        'content-length': html.length,
        'cache-control': 'no-store',
      })
      res.end(html)
    },
  }), 'music-widget: float page')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/music-widget/float/state',
    handler: async (req, res) => {
      if (req.method !== 'GET') { res.writeHead(405); res.end(); return }
      const url = new URL(req.url || '/', 'http://localhost')
      if (!tokenOk(url)) { res.writeHead(403); res.end('forbidden'); return }
      sendJson(res, 200, {
        ok: true,
        state: latest,
        age: latestAt === 0 ? null : Date.now() - latestAt,
        stale: latestAt === 0 || Date.now() - latestAt > 3000,
      })
    },
  }), 'music-widget: float state')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/music-widget/float/sync',
    handler: async (req, res) => {
      if (req.method !== 'POST') { res.writeHead(405); res.end(); return }
      if (!authorize(ctx, req, res)) return
      try {
        const body = JSON.parse(await readBody(req))
        if (!body || typeof body !== 'object') throw new Error('bad state')
        // System-fallback artwork lives behind the authenticated cover route;
        // expose it to the token-protected float page instead.
        if (typeof body.coverUrl === 'string' && body.coverUrl.startsWith('/music-widget/cover')) {
          body.coverUrl = `/music-widget/float/cover?token=${TOKEN}&v=${Date.now()}`
        }
        latest = body
        latestAt = Date.now()
        sendJson(res, 200, { ok: true })
      } catch (error) {
        sendJson(res, 400, { ok: false, error: String(error && error.message || error) })
      }
    },
  }), 'music-widget: float sync')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/music-widget/float/commands',
    handler: async (req, res) => {
      if (req.method !== 'GET') { res.writeHead(405); res.end(); return }
      if (!authorize(ctx, req, res)) return
      const items = queue.splice(0, queue.length)
      sendJson(res, 200, { ok: true, commands: items })
    },
  }), 'music-widget: float command drain')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/music-widget/float/command',
    handler: async (req, res) => {
      if (req.method !== 'POST') { res.writeHead(405); res.end(); return }
      const url = new URL(req.url || '/', 'http://localhost')
      if (!tokenOk(url)) { res.writeHead(403); res.end('forbidden'); return }
      try {
        const body = JSON.parse(await readBody(req, 1024))
        if (!body || typeof body.action !== 'string' || !ACTIONS.has(body.action)) {
          sendJson(res, 400, { ok: false, error: 'bad action' })
          return
        }
        seq += 1
        queue.push({ seq, action: body.action, value: body.value })
        while (queue.length > 20) queue.shift()
        sendJson(res, 202, { ok: true, seq })
      } catch (error) {
        sendJson(res, 400, { ok: false, error: String(error && error.message || error) })
      }
    },
  }), 'music-widget: float command')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/music-widget/float/cover',
    handler: async (req, res) => {
      if (req.method !== 'GET') { res.writeHead(405); res.end(); return }
      const url = new URL(req.url || '/', 'http://localhost')
      if (!tokenOk(url)) { res.writeHead(403); res.end('forbidden'); return }
      const file = join(dataDir(), 'cover.bin')
      let size = 0
      try { size = statSync(file).size } catch { size = 0 }
      if (size <= 0) { res.writeHead(404); res.end(); return }
      res.writeHead(200, { 'content-type': 'image/jpeg', 'content-length': size, 'cache-control': 'no-store' })
      createReadStream(file).pipe(res)
    },
  }), 'music-widget: float cover')

  const closeFloat = () => {
    floatProc = null
    killFloat()
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/music-widget/float/close',
    handler: async (req, res) => {
      if (req.method !== 'POST') { res.writeHead(405); res.end(); return }
      const url = new URL(req.url || '/', 'http://localhost')
      if (!tokenOk(url) && !authorize(ctx, req, res)) return
      closeFloat()
      sendJson(res, 200, { ok: true })
    },
  }), 'music-widget: float close')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/music-widget/float/status',
    handler: async (req, res) => {
      if (req.method !== 'GET') { res.writeHead(405); res.end(); return }
      if (!authorize(ctx, req, res)) return
      sendJson(res, 200, { ok: true, open: isFloatRunning() })
    },
  }), 'music-widget: float status')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/music-widget/float/open',
    handler: async (req, res) => {
      if (req.method !== 'POST') { res.writeHead(405); res.end(); return }
      if (!authorize(ctx, req, res)) return
      const host = req.headers.host || `127.0.0.1:${process.env.DSH_WEB_PORT || ''}`
      const url = `http://${host}/music-widget/float?token=${TOKEN}`
      try {
        closeFloat()
        const child = spawn(WINDOW_EXE, ['-Url', url], {
          detached: true, stdio: 'ignore',
        })
        child.unref()
        sendJson(res, 200, { ok: true, url })
      } catch (error) {
        sendJson(res, 500, { ok: false, error: String(error && error.message || error) })
      }
    },
  }), 'music-widget: float open')
}
