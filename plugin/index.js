/**
 * Host half of the transparent system-music widget.
 *
 * A small PowerShell helper owns the Windows side: it reads the current
 * GlobalSystemMediaTransportControls session, writes artwork, and controls the
 * default render endpoint's volume. This module keeps that helper alive, turns
 * its NDJSON state stream into the widget's HTTP API, and forwards commands.
 */
import { execFile, spawn, spawnSync } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, isAbsolute, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { registerFloat } from './float.js'

const HERE = dirname(fileURLToPath(import.meta.url))
const HELPER = join(HERE, 'helper.ps1')
const STATE_ROUTE = '/music-widget/state'
const COVER_ROUTE = '/music-widget/cover'
const COMMAND_ROUTE = '/music-widget/command'
const LAUNCH_ROUTE = '/music-widget/launch-app'
const PICK_APP_ROUTE = '/music-widget/pick-app'
const COMMAND_ACTIONS = new Set(['prev', 'next', 'toggle', 'seek', 'volume', 'mute'])
const MAX_BODY_BYTES = 4096

export const inject = ['connection', 'webServer']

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

function failure(code, message) {
  return { ok: false, error: { code, message } }
}

function guard(handler) {
  return async (req, res, peer) => {
    try {
      await handler(req, res, peer)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      try { process.emitWarning(`music-widget route failed: ${message}`) } catch { }
      if (res.headersSent) { try { res.destroy() } catch { } return }
      try {
        res.writeHead(500, { 'content-type': 'application/json; charset=utf-8' })
        res.end(JSON.stringify({ ok: false, error: { code: 'music-widget/route-failed', message } }))
      } catch { }
    }
  }
}

async function readBody(req) {
  // Harness builds may hand a route either a Node stream or an already-read
  // payload; support both so a POST never dies on a missing stream API.
  if (typeof req?.on !== 'function') {
    if (typeof req?.text === 'function') {
      const text = await req.text()
      return typeof text === 'string' ? text : ''
    }
    if (typeof req?.body === 'string') return req.body
    if (Buffer.isBuffer(req?.body)) return req.body.toString('utf8')
    if (typeof req?.json === 'function') return JSON.stringify(await req.json())
    return ''
  }
  return new Promise((resolve, reject) => {
    // A drained body never reaches 'end' again; treat it as empty instead of hanging.
    if (req.readableEnded) {
      resolve('')
      return
    }
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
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

function powershellPath() {
  const root = process.env.SystemRoot || process.env.windir || 'C:\\Windows'
  return join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
}

export function apply(ctx) {
  const dir = dataDir()
  mkdirSync(dir, { recursive: true })
  registerFloat(ctx)
  const commandFile = join(dir, 'command.json')
  const commandTemp = join(dir, 'command.json.tmp')
  const coverFile = join(dir, 'cover.bin')

  let child = null
  let stopped = false
  let restartTimer = null
  let stdoutBuffer = ''
  let stderrTail = ''
  let lastState = null
  let lastStateAt = 0
  let lastError = ''
  let commandSeq = 0

  const snapshot = () => {
    const age = lastStateAt === 0 ? null : Date.now() - lastStateAt
    return {
      ok: true,
      state: lastState,
      age,
      stale: age === null || age > 2500,
      starting: lastState === null && lastError === '',
      error: lastError,
      now: Date.now(),
    }
  }

  const rememberError = (message) => {
    lastError = String(message || '音乐服务未响应').slice(0, 600)
  }

  // Bundle reloads can leave an older PowerShell helper behind. Keeping exactly
  // one helper matters because every helper consumes the same command file, so
  // a single toggle could otherwise be applied twice.
  const killStaleHelpers = () => {
    if (process.platform !== 'win32') return
    const script = [
      '$helper = $env:DSH_MW_HELPER',
      '$data = $env:DSH_MW_DATA',
      "Get-CimInstance Win32_Process -Filter \"Name='powershell.exe'\" |",
      '  Where-Object { $_.CommandLine -and $_.CommandLine.Contains($helper) -and $_.CommandLine.Contains($data) } |',
      '  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }',
    ].join('\n')
    try {
      spawnSync(powershellPath(), [
        '-NoLogo',
        '-NoProfile',
        '-NonInteractive',
        '-Command', script,
      ], {
        env: { ...process.env, DSH_MW_HELPER: HELPER, DSH_MW_DATA: dir },
        windowsHide: true,
        stdio: 'ignore',
        timeout: 5000,
      })
    } catch {
      // If the cleanup probe fails, the new helper still starts; the next
      // reload retries the probe.
    }
  }

  const startHelper = () => {
    if (stopped || child !== null) return
    if (process.platform !== 'win32') {
      rememberError('此浮窗仅支持 Windows。')
      return
    }
    if (!existsSync(HELPER)) {
      rememberError('找不到音乐服务脚本 helper.ps1。')
      return
    }

    killStaleHelpers()
    stdoutBuffer = ''
    stderrTail = ''
    try {
      child = spawn(powershellPath(), [
        '-NoLogo',
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy', 'Bypass',
        '-File', HELPER,
        '-DataDir', dir,
        '-ParentPid', String(process.pid),
      ], {
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    } catch (error) {
      child = null
      rememberError(error instanceof Error ? error.message : String(error))
      return
    }

    child.stdout.setEncoding('utf8')
    child.stdout.on('data', (chunk) => {
      stdoutBuffer += chunk
      let newline = stdoutBuffer.indexOf('\n')
      while (newline !== -1) {
        const line = stdoutBuffer.slice(0, newline).trim()
        stdoutBuffer = stdoutBuffer.slice(newline + 1)
        if (line.startsWith('{')) {
          try {
            const value = JSON.parse(line)
            if (value && value.ok === true) {
              lastState = value
              lastStateAt = Date.now()
              lastError = typeof value.error === 'string' ? value.error.slice(0, 600) : ''
            }
          } catch {
            // A partial or malformed line is replaced by the next poll.
          }
        }
        newline = stdoutBuffer.indexOf('\n')
      }
    })

    child.stderr.setEncoding('utf8')
    child.stderr.on('data', (chunk) => {
      stderrTail = (stderrTail + chunk).slice(-2000)
    })

    child.once('error', (error) => {
      rememberError(error instanceof Error ? error.message : String(error))
    })

    child.once('exit', (code, signal) => {
      child = null
      if (stopped) return
      if (lastState === null || Date.now() - lastStateAt > 2000) {
        const detail = stderrTail.trim()
        rememberError(detail !== '' ? detail : `音乐服务已退出（${signal || code || 'unknown'}）。`)
      }
      if (restartTimer === null) {
        restartTimer = setTimeout(() => {
          restartTimer = null
          startHelper()
        }, 1500)
      }
    })
  }

  const stopHelper = () => {
    if (restartTimer !== null) {
      clearTimeout(restartTimer)
      restartTimer = null
    }
    if (child !== null) {
      const running = child
      child = null
      try { running.kill() } catch { }
    }
  }

  const sendCommand = (action, value) => {
    if (child === null) {
      throw new Error('音乐服务尚未连接。')
    }
    commandSeq += 1
    const payload = { seq: commandSeq, action }
    if (value !== undefined) payload.value = value
    const text = JSON.stringify(payload)
    try {
      writeFileSync(commandTemp, text, 'utf8')
      renameSync(commandTemp, commandFile)
    } catch {
      // Rare antivirus/file-lock contention: the next poll reads a complete
      // small write just as reliably.
      writeFileSync(commandFile, text, 'utf8')
    }
    return commandSeq
  }

  ctx.effect(() => {
    stopped = false
    startHelper()
    return () => {
      stopped = true
      stopHelper()
    }
  }, 'music-widget: system media helper')

  const route = (spec, label) => ctx.effect(
    () => ctx.webServer.register({ ...spec, handler: guard(spec.handler) }),
    label,
  )

  route({
    kind: 'exact',
    path: STATE_ROUTE,
    handler: async (req, res) => {
      if (req.method !== 'GET') {
        res.writeHead(405, { allow: 'GET' })
        res.end('method not allowed')
        return
      }
      sendJson(res, 200, snapshot())
    },
  }, 'music-widget: state route')

  route({
    kind: 'exact',
    path: COVER_ROUTE,
    handler: async (req, res) => {
      if (req.method !== 'GET') {
        res.writeHead(405, { allow: 'GET' })
        res.end('method not allowed')
        return
      }
      let size = 0
      try {
        size = statSync(coverFile).size
      } catch {
        size = 0
      }
      if (size <= 0) {
        res.writeHead(404, { 'cache-control': 'no-store' })
        res.end('no artwork')
        return
      }
      const mime = typeof lastState?.coverMime === 'string' && lastState.coverMime.startsWith('image/')
        ? lastState.coverMime
        : 'image/jpeg'
      res.writeHead(200, {
        'content-type': mime,
        'content-length': size,
        'cache-control': 'no-store',
      })
      createReadStream(coverFile).pipe(res)
    },
  }, 'music-widget: cover route')

  route({
    kind: 'exact',
    path: PICK_APP_ROUTE,
    handler: async (req, res) => {
      if (req.method !== 'POST') {
        res.writeHead(405, { allow: 'POST' })
        res.end('method not allowed')
        return
      }

      const script = [
        'Add-Type -AssemblyName System.Windows.Forms',
        "$d = New-Object System.Windows.Forms.OpenFileDialog",
        "$d.Title = '选择本地应用'",
        "$d.Filter = '应用程序 (*.exe)|*.exe'",
        '$d.CheckFileExists = $true',
        '$d.Multiselect = $false',
        'if ($d.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { [Console]::Out.Write($d.FileName) }',
      ].join('; ')

      execFile(powershellPath(), ['-NoProfile', '-STA', '-WindowStyle', 'Hidden', '-Command', script], {
        windowsHide: true,
        timeout: 120000,
        maxBuffer: 64 * 1024,
        encoding: 'utf8',
      }, (error, stdout) => {
        if (error && error.killed) {
          sendJson(res, 408, failure('music-widget/pick-timeout', '选择文件超时。'))
          return
        }
        if (error) {
          sendJson(res, 500, failure('music-widget/pick-failed', error.message || '无法打开选择文件对话框。'))
          return
        }
        const selected = typeof stdout === 'string' ? stdout.trim() : ''
        sendJson(res, 200, { ok: true, path: selected || null })
      })
    },
  }, 'music-widget: pick local app')

  route({
    kind: 'exact',
    path: LAUNCH_ROUTE,
    handler: async (req, res) => {
      if (req.method !== 'POST') {
        res.writeHead(405, { allow: 'POST' })
        res.end('method not allowed')
        return
      }

      let body
      try {
        body = JSON.parse(await readBody(req))
      } catch (error) {
        sendJson(res, 400, failure('music-widget/bad-json', error instanceof Error && error.message === 'body too large'
          ? '请求内容过大。'
          : '请求内容不是有效的 JSON。'))
        return
      }

      const target = typeof body?.path === 'string' ? body.path.trim() : ''
      if (!target || target.length > 1024 || !isAbsolute(target)) {
        sendJson(res, 400, failure('music-widget/bad-app-path', '请填写本地应用的完整 exe 路径。'))
        return
      }
      if (!target.toLowerCase().endsWith('.exe')) {
        sendJson(res, 400, failure('music-widget/bad-app-path', '目前仅支持启动 .exe 程序。'))
        return
      }

      try {
        if (!statSync(target).isFile()) {
          sendJson(res, 404, failure('music-widget/app-missing', '找不到该应用，请检查路径。'))
          return
        }
        const child = spawn(target, [], { detached: true, stdio: 'ignore', windowsHide: false })
        child.on('error', () => {})
        child.unref()
        sendJson(res, 202, { ok: true })
      } catch (error) {
        sendJson(res, 404, failure('music-widget/app-launch-failed', error instanceof Error ? error.message : String(error)))
      }
    },
  }, 'music-widget: launch local app')

  route({
    kind: 'exact',
    path: COMMAND_ROUTE,
    handler: async (req, res) => {
      if (req.method !== 'POST') {
        res.writeHead(405, { allow: 'POST' })
        res.end('method not allowed')
        return
      }

      let body
      try {
        body = JSON.parse(await readBody(req))
      } catch (error) {
        sendJson(res, 400, failure('music-widget/bad-json', error instanceof Error && error.message === 'body too large'
          ? '请求内容过大。'
          : '请求内容不是有效的 JSON。'))
        return
      }

      const action = body?.action
      if (typeof action !== 'string' || !COMMAND_ACTIONS.has(action)) {
        sendJson(res, 400, failure('music-widget/bad-action', '不支持的播放操作。'))
        return
      }

      let value
      if (action === 'seek') {
        value = Number(body.value)
        if (!Number.isFinite(value) || value < 0 || value > 86400) {
          sendJson(res, 400, failure('music-widget/bad-value', '进度值无效。'))
          return
        }
      } else if (action === 'volume') {
        value = Number(body.value)
        if (!Number.isFinite(value) || value < 0 || value > 1) {
          sendJson(res, 400, failure('music-widget/bad-value', '音量值无效。'))
          return
        }
      }

      try {
        const seq = sendCommand(action, value)
        sendJson(res, 202, { ok: true, seq })
      } catch (error) {
        sendJson(res, 503, failure('music-widget/offline', error instanceof Error ? error.message : String(error)))
      }
    },
  }, 'music-widget: command route')
}
