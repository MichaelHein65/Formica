import {readArchive,writeArchive} from './archive.js'
import {observe} from './observations.js'
import {moduleActions} from './web/modules.js'
import { atomicWrite, decode, encode, saveCopy, validId } from './storage.js'
import http from 'node:http'
import { execFile } from 'node:child_process'
import { readFileSync, existsSync, copyFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { advance, care, found, status, upgrade } from './simulation.js'

const base = dirname(fileURLToPath(import.meta.url))
const piConfig = resolve(base, 'data/pi-host')
const piHost = !process.env.FORMICA_SAVE && existsSync(piConfig) ? readFileSync(piConfig, 'utf8').trim() : null
if (piHost !== null && !/^[\w.-]+$/.test(piHost)) throw Error('Ungültiger SSH-Name in data/pi-host')
const file = resolve(process.env.FORMICA_SAVE || resolve(base, 'data/kolonie.json'))
const host = piHost ? '127.0.0.1' : process.env.HOST || '127.0.0.1'
const port = Number(process.env.PORT || 4173)
const socket = process.env.FORMICA_SOCKET
const assets = {
  '/': 'web/index.html', '/style.css': 'web/style.css', '/app.js': 'web/app.js',
  '/i18n.js':'web/i18n.js','/en.js':'web/en.js',
  '/sources.js':'web/sources.js',
  '/report.js':'web/report.js','/analysis.js':'web/analysis.js',
  '/render.js':'web/render.js', '/modules.js':'web/modules.js', '/trails.js':'web/trails.js', '/relief.js':'web/relief.js',
  '/routes.js': 'web/routes.js', '/habitat.js': 'web/habitat.js', '/workers.js': 'web/workers.js',
  '/soil.png':'web/materials/soil.png', '/moss.png':'web/materials/moss.png', '/bark.png':'web/materials/bark.png',
  '/brood.js':'web/brood.js', '/queen.js': 'web/queen.js', '/scene.js': 'web/scene.js',
  '/wald.png': 'Konzept/Terrarium.png', '/nest.png': 'Konzept/Kammerboden.png',
  '/anlage.png': 'Konzept/Grosse-Kolonie.png', '/queen.png': 'Konzept/Gruendungskammer.png',
  '/three.module.js': 'node_modules/three/build/three.module.js',
  '/three.core.js': 'node_modules/three/build/three.core.js',
  '/lucide.js': 'node_modules/lucide/dist/umd/lucide.min.js',
  '/serif.woff2': 'node_modules/@fontsource/lora/files/lora-latin-500-normal.woff2',
  '/sans.woff2': 'node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2'
}
const mime = { html: 'text/html', css: 'text/css', js: 'text/javascript', png: 'image/png', woff2: 'font/woff2' }
const files = new Map(Object.entries(socket ? {} : assets).map(([url, name]) =>
  [url, [readFileSync(resolve(base, name)), mime[name.split('.').pop()]]]))
const requireSave = process.env.FORMICA_REQUIRE_SAVE === '1'
const archiveFile=file+'.observations.gz'
let colony, disk, blocked, archive, archiveSaved=true
if (!piHost) {
  try {
    if (requireSave || existsSync(file)) {
      disk = readFileSync(file, 'utf8')
      colony = decode(disk, !requireSave)
      archive=readArchive(archiveFile,disk)
    }
  } catch (error) {
    blocked = true
    console.error('Spielstand gesperrt', error)
  }
}

let lastContact = 0, lastCopy = 0, copyFailed = false
// Only send the validated action name to the Pi. Never replay a failed care request.
function requestPi(action, id, res, history) {
  const snapshot = !history && (action || Date.now()-lastContact > 60000 || Date.now()-lastCopy > 900000 || copyFailed)
  const method = action ? '-X POST -H X-Formica:1 -H X-Formica-Id:' + id : ''
  const extra = snapshot ? '-H X-Formica-Snapshot:1' : ''
  const command = `curl -sS --max-time 5 --unix-socket /run/formica/server.sock ${extra} ${method} -w '%{http_code}' http://localhost/api/${history?'observations':action || 'state'}`
  execFile('ssh', ['-T', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=5',
    '-o', 'ControlMaster=auto', '-o', 'ControlPersist=45s', '-o', 'ControlPath=~/.ssh/formica-%C',
    '--', piHost, command], {timeout: 12000,maxBuffer:24*1024*1024}, (error, output) => {
    try {
      if (error) throw error
      const code = Number(output.slice(-3))
      const data = JSON.parse(output.slice(0, -3))
      if (![200,409,503].includes(code)) throw Error('Unerwartete Antwort')
      if (code === 200) {
        if(!history)lastContact = Date.now()
        if (snapshot && data.snapshot) {
          try {
            saveCopy(resolve(base,'data/backups/latest.json'), data.snapshot)
            lastCopy = lastContact
            copyFailed = false
          } catch (err) {
            if (!copyFailed) console.error('Mac-Sicherung fehlgeschlagen', err)
            copyFailed = true
          }
        }
        delete data.snapshot
        data.macBackupFailed = copyFailed
        data.pi = true
      } else lastContact = 0
      res.writeHead(code)
      res.end(JSON.stringify(data))
    } catch {
      lastContact = 0
      res.writeHead(503)
      res.end(JSON.stringify({error:'Pi nicht erreichbar. Bitte Verbindung und Spielstand prüfen.'}))
    }
  })
}

class Conflict extends Error {}
function update(now, action, id) {
  if (blocked) throw Error('Spielstand gesperrt')
  // Refuse to overwrite a file that has changed or disappeared outside this process.
  if ((disk !== undefined || existsSync(file)) && readFileSync(file,'utf8') !== disk) {
    blocked = true
    throw Error('Spielstand auf Datenträger verändert')
  }
  const receipt = id && colony?.receipts?.find(r => r.id === id)
  if (receipt) {
    if (receipt.action !== action) throw new Conflict('Kennung wurde bereits verwendet.')
    action = undefined
  }
  if (!action && (!colony || (archive && colony.timing===1 && colony.supply && colony.life && colony.modules && colony.cycle && (now - colony.time < 60000 || !colony.health)))) return
  let next = structuredClone(colony), history
  if (next) {
    if (next.timing!==1 || !next.supply) {
      copyFileSync(file, file+'.vor-versorgung-'+now+'.bak')
      upgrade(next)
    }
    history=observe(next,structuredClone(archive))
    advance(next, now)
  }
  if (action === 'start' && !next || action === 'restart' && next?.health === 0) {
    next = found(now)
    history=observe(next)
    advance(next,now)
  } else if (action) {
    if (!next) throw new Conflict('Gründe zuerst eine Kolonie.')
    try { care(next, action) } catch (err) { throw new Conflict(err.message) }
  }
  if (action) next.receipts = [{id,action}, ...colony?.receipts || []].slice(0,128)
  const raw = encode(next)
  if(raw!==disk)atomicWrite(file,raw)
  disk = raw
  colony = next
  archive=history
  archiveSaved=writeArchive(archiveFile,disk,archive)
}

if (!piHost) {
  const heartbeat = () => {
    try { update(Date.now()) } catch (error) { console.error(error) }
    // A storage fault is reported to the client. A stalled event loop needs a restart.
    if (process.env.WATCHDOG_USEC && process.env.NOTIFY_SOCKET) {
      execFile('systemd-notify',['WATCHDOG=1'],{timeout:5000},err => {
        if (err) console.error('Watchdog',err)
      })
    }
  }
  heartbeat()
  setInterval(heartbeat, 60000).unref()
}

http.createServer((req, res) => {
  if (piHost && ![`127.0.0.1:${port}`, `localhost:${port}`].includes(req.headers.host)) {
    res.writeHead(403)
    return res.end()
  }
  const path = req.url.split('?')[0]
  if (files.has(path) && req.method === 'GET') {
    const [data, type] = files.get(path)
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': type === 'image/png' ? 'max-age=3600' : 'no-cache' })
    return res.end(data)
  }
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Type', 'application/json')
  const history=path==='/api/observations'
  let action
  if (req.method === 'POST' && path.startsWith('/api/') && ['start','mist','water','feed','drop','restart',...moduleActions].includes(path.slice(5))
      && req.headers['x-formica'] === '1' && (!req.headers.origin || req.headers.origin === 'http://' + req.headers.host)) {
    action = path.slice(5)
  } else if (req.method !== 'GET' || !history && path !== '/api/state') {
    res.writeHead(404)
    return res.end('{}')
  }
  const id = action && req.headers['x-formica-id']
  if (action && !validId(id)) {
    res.writeHead(409)
    return res.end(JSON.stringify({error:'Bitte die Ansicht neu laden.'}))
  }
  if (piHost) return requestPi(action, id, res, history)
  try {
    const now = Date.now()
    update(now, action, id)
    if(history)return res.end(JSON.stringify({archive,archiveSaved}))
    const result = status(colony, now)
    result.observations=!!archive
    if(process.env.FORMICA_DEMO==='1' && process.env.FORMICA_SAVE)result.demo=true
    if (socket && req.headers['x-formica-snapshot'] === '1') result.snapshot = disk
    res.end(JSON.stringify(result))
  } catch (error) {
    if (error instanceof Conflict) {
      res.writeHead(409)
      return res.end(JSON.stringify({error:error.message}))
    }
    console.error(error)
    res.writeHead(503)
    res.end(JSON.stringify({storage:true, error:'Spielstand gesperrt. Bitte Datei und Sicherungen auf dem Server prüfen.'}))
  }
}).listen(socket ? {path: socket} : {port, host}, () => {
  console.log('Formica läuft auf ' + (socket || 'http://' + host + ':' + port))
})
