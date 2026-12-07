const fs = require('node:fs')
const vm = require('node:vm')

const raw = fs.readFileSync(require('node:path').join(__dirname, '..', 'plugin', 'client.js'), 'utf8')
const source = raw.replace(/\r\n/g, '\n')
const marker = "    return {\n      inject: ['slots', 'locale'],"
if (!source.includes(marker)) throw new Error('plugin return marker not found')
const instrumented = source.replace(marker, "    globalThis.__mwTest = { readPanelState, panelCoverUrl }\n" + marker)

const React = {
  createElement() { return {} },
  Fragment: Symbol('Fragment'),
  useState() { return [null, () => {}] },
  useEffect() {},
  useRef() { return { current: null } },
}

const sandbox = {
  window: {
    __ModuleLoader__: { load(definition) { sandbox.__definition = definition } },
    localStorage: { getItem() { return null }, setItem() {} },
    innerWidth: 1920,
    innerHeight: 1080,
    addEventListener() {},
    removeEventListener() {},
  },
  document: { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} },
  console,
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  Date,
  Math,
  Number,
  String,
  JSON,
  encodeURIComponent,
}
sandbox.globalThis = sandbox
vm.createContext(sandbox)
vm.runInContext(instrumented, sandbox)

const definition = sandbox.__definition
if (!definition || typeof definition.factory !== 'function') throw new Error('module was not registered')
definition.factory((id) => {
  if (id === 'react') return React
  if (id === 'react-dom') return { createPortal(node) { return node } }
  throw new Error('unexpected require: ' + id)
})

const { readPanelState, panelCoverUrl } = sandbox.__mwTest
const assert = require('node:assert/strict')

const localTrack = {
  title: '夜航',
  artist: '测试歌手',
  album: '测试专辑',
  path: 'E:/Music/夜航.flac',
  durationSec: 245,
  hasCover: true,
  coverUrl: '',
}
const engine = {
  getSnapshot() {
    return {
      queue: [localTrack],
      index: 0,
      playing: true,
      currentTime: 61.5,
      duration: 245,
      volume: 0.42,
      muted: true,
    }
  },
}
const local = readPanelState(engine)
assert.equal(local.source, 'panel')
assert.equal(local.state.hasSession, true)
assert.equal(local.state.title, '夜航')
assert.equal(local.state.artist, '测试歌手')
assert.equal(local.state.duration, 245)
assert.equal(local.state.position, 61.5)
assert.equal(local.state.canSeek, true)
assert.equal(local.state.volume, 0.42)
assert.equal(local.state.muted, true)
assert.equal(local.state.coverUrl, '/music/cover?path=' + encodeURIComponent(localTrack.path))

const online = readPanelState({
  getSnapshot() {
    return {
      queue: [{
        title: 'Online',
        artist: 'Singer',
        path: 'online:netease:123',
        durationSec: 180,
        hasCover: true,
        coverUrl: 'https://p1.music.126.net/cover.jpg',
      }],
      index: 0,
      playing: false,
      currentTime: 10,
      duration: 0,
      volume: 1,
      muted: false,
    }
  },
})
assert.equal(online.state.duration, 180)
assert.equal(online.state.coverUrl, 'https://p1.music.126.net/cover.jpg')
assert.equal(online.state.playing, false)

assert.equal(readPanelState({ getSnapshot() { return { queue: [], index: -1 } } }), null)
assert.equal(readPanelState(null), null)
assert.equal(panelCoverUrl({ hasCover: true, path: 'E:/a.mp3' }), '/music/cover?path=E%3A%2Fa.mp3')
assert.equal(panelCoverUrl({ coverUrl: 'music/cover?path=x' }), '/music/cover?path=x')
assert.equal(panelCoverUrl({ hasCover: false }), null)

console.log('panel adapter tests passed')
