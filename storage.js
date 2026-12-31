import {dropCapacity} from './web/sources.js'
import {phases} from './seasons.js'
import {moduleActions,galleries,digWork,permits} from './web/modules.js'
import { edges, sites, edgeId, labels, seatCount } from './web/trails.js'
import { createHash, randomUUID } from 'node:crypto'
import { openSync, closeSync, readFileSync, writeFileSync, fsyncSync, renameSync, unlinkSync,
  existsSync, mkdirSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'

const checksum = state => createHash('sha256').update(JSON.stringify(state)).digest('hex')
const amount = n => Number.isFinite(n) && n >= 0
const count = n => Number.isSafeInteger(n) && n >= 0
const percent = n => amount(n) && n <= 100
export const validId = id => typeof id === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)

function validPath(path) {
  return Array.isArray(path) && path.length>0 && path.every((k,i)=>Object.hasOwn(sites,k) &&
    (!i || edges[edgeId(path[i-1],k)]))
}
function validAnt(a) {
  if (!a || !count(a.id) || !sites[a.home] || !count(a.experience) || !amount(a.crop) ||
      ![a.curiosity,a.energy,a.hunger,a.dirt].every(n=>amount(n) && n<=1) ||
      !a.deadEnds || (a.memory && !validPath(a.memory)))return false
  const m=a.task
  return m===null || (m && Object.hasOwn(labels,m.job) && validPath(m.path) &&
    m.path[0]===a.home && m.path.at(-1)===a.home &&
    (m.seat===undefined || count(m.seat) && m.seat<seatCount) && m.wait && count(m.goal) && m.goal<m.path.length &&
    amount(m.start) && amount(m.end) && m.end>=m.start && amount(m.speed) && m.speed>0)
}

function validate(s, legacy) {
  if (!s || !count(s.start) || !count(s.time) || s.time < s.start ||
      ![s.health,s.food,s.water,s.moisture].every(percent) || !count(s.workers) ||
      !Array.isArray(s.adults) || !Array.isArray(s.brood) || !Array.isArray(s.journal) ||
      !s.journal.every(e => count(e.at) && typeof e.message === 'string') ||
      !s.adults.every(a => count(a.born) && count(a.count)) ||
      s.adults.reduce((n,a) => n+a.count,0) !== s.workers) throw Error('Spielstand unvollständig')
  if (legacy && (s.timing == null || !s.supply)) return
  if(s.drop!==undefined && (!amount(s.drop) || s.drop>dropCapacity))throw Error('Ungültiger Zuckertropfen')
  if(s.modules!==undefined){
    const {forest,meadow,heath}=s.modules||{}
    if(![forest,meadow,heath].every(m=>percent(m?.moisture)) || meadow.connected!==true ||
       typeof heath.connected!=='boolean' || typeof heath.draining!=='boolean' || heath.draining && !heath.connected ||
       !galleries.every(g=>count(forest[g.chamber]) && forest[g.chamber]<=g.points.length*digWork))
      throw Error('Ungültiger Beckenstand')
  }
  if(s.cycle!==undefined){
    const c=s.cycle
    if(!c || !Object.hasOwn(phases,c.phase) || !amount(c.fat) || c.fat>1 ||
       (c.phase==='build' ? !count(c.buildUntil)||c.buildUntil<=s.time||c.adoptedAt!==undefined : c.buildUntil!==undefined) ||
       c.adoptedAt!==undefined && (!count(c.adoptedAt)||c.adoptedAt<s.start||c.adoptedAt>s.time) ||
       c.coolingAt!==undefined && (!count(c.coolingAt)||c.adoptedAt==null||c.coolingAt<c.adoptedAt||c.coolingAt>s.time))
      throw Error('Ungültiger Jahreszyklus')
  }
  if(s.mistTimes!==undefined && (!Array.isArray(s.mistTimes) || s.mistTimes.length>12 ||
     !s.mistTimes.every(at=>count(at) && at>=s.start && at<=s.time)))throw Error('Ungültige Befeuchtung')
  if(s.brood.some(b=>b.candidate!==undefined && (!b.candidate ||
      !['eggRoom','larvae','pupae','lowerNursery','lowerVault'].includes(b.candidate.room) ||
      !permits(s,b.candidate.room) || ![0,1,2].includes(b.candidate.stage) ||
      !count(b.candidate.since) || b.candidate.since>s.time)))throw Error('Ungültiges Kammerziel')
  if(s.life) {
    const l=s.life
    if(!count(l.seed) || !count(l.serial) || !l.visits || !l.seen || !l.trails ||
       !Object.entries(l.trails).every(([k,n])=>edges[k] && amount(n) && n<=1) ||
       !s.adults.every(({ant:a})=>validAnt(a) && permits(s,a.home) && (!a.memory || a.memory.every(k=>permits(s,k))) &&
         (!a.dropMemory || validPath(a.dropMemory) && a.dropMemory[0]===a.home && a.dropMemory.at(-1)==='cliff' && a.dropMemory.every(k=>permits(s,k))) &&
         (!a.task || a.task.path.every(k=>permits(s,k)) && (a.task.job!=='dig' || galleries.some(g=>g.chamber===a.task.gallery)))) || new Set(s.adults.map(x=>x.ant.id)).size!==s.workers ||
       !s.brood.every(b=>!b.place || ['eggs','eggRoom','larvae','pupae','lowerNursery','lowerVault'].includes(b.place) && permits(s,b.place))) {
      throw Error('Ungültiger Verhaltenszustand')
    }
  }
  const f = s.supply
  if (s.timing !== 1 || !count(s.seed) || !amount(s.eggBudget) || !count(s.routeStart) ||
      !count(s.trips) || !percent(s.reserve) || !s.adults.every(a => amount(a.death)) ||
      !s.brood.every(b => [0,1,2].includes(b.stage) && count(b.count) && amount(b.progress) && amount(b.factor)) ||
      !f || ![f.crop,f.protein,f.planned,f.deficit,f.meals,f.initialTrips].every(amount) ||
      !Array.isArray(f.runs) || !f.runs.every(r => count(r.i) && amount(r.amount) &&
        (r.source===undefined || r.source==='sap' || r.source==='cliff' && r.kind==='sugar' && s.drop!==undefined) &&
        [r.start,r.pickup,r.arrival].every(Number.isFinite) && ['sugar','protein'].includes(r.kind)) ||
      (s.usage !== undefined && (!Array.isArray(s.usage) || s.usage.length>24 ||
        !s.usage.every(b=>count(b.minutes) && b.minutes>0 && b.minutes<=60 &&
          [b.water,b.moisture,b.food].every(amount)))) ||
      (s.receipts !== undefined && (!Array.isArray(s.receipts) ||
        !s.receipts.every(r => validId(r.id) && ['mist','water','feed','drop','start','restart',...moduleActions].includes(r.action))))) {
    throw Error('Ungültiger Koloniezustand')
  }
}

export function encode(state) {
  validate(state, false)
  return JSON.stringify({...state, sha256:checksum(state)})
}

export function decode(raw, allowLegacy = false) {
  const {sha256, ...state} = JSON.parse(raw)
  const legacy = allowLegacy && sha256 === undefined
  if (!legacy && sha256 !== checksum(state)) throw Error('Prüfsumme des Spielstands stimmt nicht')
  validate(state, legacy)
  return state
}

// Flush the temporary file before publishing it, then persist the directory entry.
export function atomicWrite(file, raw) {
  const dir = dirname(file)
  mkdirSync(dir, {recursive:true, mode:0o700})
  const temp = file + '.' + randomUUID() + '.tmp'
  const fd = openSync(temp, 'wx', 0o600)
  try {
    try {
      writeFileSync(fd, raw)
      fsyncSync(fd)
    } finally { closeSync(fd) }
    renameSync(temp, file)
    const directory = openSync(dir, 'r')
    try { fsyncSync(directory) } finally { closeSync(directory) }
  } finally {
    if (existsSync(temp)) unlinkSync(temp)
  }
}

export function saveCopy(file, raw) {
  const state = decode(raw)
  if (existsSync(file)) {
    const prior = readFileSync(file, 'utf8')
    decode(prior) // Never silently replace damaged evidence.
    if (prior === raw) return state
  }
  atomicWrite(file, raw)
  decode(readFileSync(file, 'utf8'))
  return state
}

export function daily(file, date = new Date()) {
  const dir = join(dirname(file), 'backups')
  const day = [date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
  const target = join(dir, day + '.json')
  const raw = readFileSync(file,'utf8')
  decode(raw)
  if (!existsSync(target)) saveCopy(target, raw)
  else decode(readFileSync(target,'utf8'))
  const days = readdirSync(dir).filter(name=>/^\d{4}-\d{2}-\d{2}\.json$/.test(name)).sort()
  for (const name of days) decode(readFileSync(join(dir,name),'utf8'))
  for (const name of days.slice(0,-7)){
    const old=join(dir,name)
    unlinkSync(old)
    if(existsSync(old+'.observations.gz'))unlinkSync(old+'.observations.gz')
  }
  return target
}

export function restore(file, selected) {
  const raw = readFileSync(selected,'utf8')
  decode(raw)
  if (existsSync(file)) atomicWrite(file + '.vor-restore-' + Date.now() + '.bak', readFileSync(file))
  atomicWrite(file,raw)
  return decode(readFileSync(file,'utf8'))
}
