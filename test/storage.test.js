import { dirname } from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { request } from 'node:http'
import { found, advance, day } from '../simulation.js'
import { encode, decode, daily, restore, atomicWrite, saveCopy } from '../storage.js'

function workspace(t) {
  const dir=mkdtempSync(tmpdir()+'/fm-')
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return dir+'/state.json'
}
const start= Date.UTC(2026,6,1)

test('Sieben geprüfte Tagesstände, keine Löschung bei Defekt', t=>{
  const file=workspace(t)
  const dir=dirname(file)+'/backups'
  const state=found(start)
  for(let i=1;i<=9;i++) {
    advance(state,start+i*day)
    atomicWrite(file,encode(state))
    daily(file,new Date(2026,6,i))
  }
  const names=readdirSync(dir)
  assert.equal(names.length,7)
  assert.equal(names.sort()[0],'2026-07-03.json')
  const target=dir+'/2026-07-09.json'
  const bad=readFileSync(target,'utf8').replace('"workers":20','"workers":21')
  writeFileSync(target,bad)
  assert.throws(()=>daily(file,new Date(2026,6,10)))
  assert.throws(()=>saveCopy(target,encode(state)))
  assert.equal(readFileSync(target,'utf8'),bad)
  assert.ok(existsSync(dir+'/2026-07-03.json'))
})

test('Beschädigter Stand bleibt erhalten, 24 Stunden Nachlauf entsprechen Dauerbetrieb', t=>{
  const file=workspace(t)
  const state=found(start)
  advance(state,start+day)
  atomicWrite(file,encode(state))
  const selected=daily(file)
  const broken='{"start":'
  writeFileSync(file,broken)
  assert.throws(()=>daily(file))
  const recovered=restore(file,selected)
  const archived=readdirSync(dirname(file)).find(n=>n.includes('vor-restore-'))
  assert.equal(readFileSync(dirname(file)+'/'+archived,'utf8'),broken)
  advance(recovered,start+2*day)
  for(let i=1;i<=1440;i++)advance(state,start+day+i*60000)
  assert.deepEqual(recovered,state)
  writeFileSync(selected,broken)
  assert.throws(()=>restore(file,selected))
  assert.deepEqual(decode(readFileSync(file,'utf8')),foundAfterDay())
  function foundAfterDay() { const s=found(start); advance(s,start+day); return s }
})

async function launch(file) {
  const socketPath=file+'.sock'
  rmSync(socketPath,{force:true})
  const proc=spawn(process.execPath,['server.js'],{env:{...process.env, FORMICA_SAVE:file,
    FORMICA_SOCKET:socketPath,FORMICA_REQUIRE_SAVE:'1'}})
  await Promise.race([once(proc.stdout,'data'),once(proc,'exit').then(()=>{throw Error('Serverstart')})])
  return {
    api(action='state',id=randomUUID()) {
      return new Promise((resolve,reject)=>{
        request({socketPath,path:'/api/'+action,method:['state','observations'].includes(action)?'GET':'POST',
          headers:{'X-Formica':'1','X-Formica-Id':id,'X-Formica-Snapshot':'1'}},res=>{
          let data=''
          res.setEncoding('utf8')
          res.on('data',chunk=>data+=chunk)
          res.on('end',()=>resolve({code:res.statusCode,body:JSON.parse(data)}))
        }).on('error',reject).end()
      })
    },
    async stop() { proc.kill('SIGKILL'); await once(proc,'exit') }
  }
}

test('Ausfall vor und nach Pflege, doppelte Kennung nach Neustart',async t=>{
  const file=workspace(t)
  const s=found(Date.now())
  s.moisture=50
  atomicWrite(file,encode(s))
  const id=randomUUID()
  let service=await launch(file)
  try {
    assert.equal((await service.api()).body.moisture,50)
    await service.stop()
    service=await launch(file)
    assert.equal((await service.api()).body.receipts,undefined)
    await service.api('mist',id)
    await service.stop()
    service=await launch(file)
    const result=await service.api('mist',id)
    assert.equal(result.code,200)
    assert.equal(result.body.moisture,58)
    assert.equal(result.body.receipts[0].id,id)
    assert.equal(decode(result.body.snapshot).journal.length,2)
    assert.equal((await service.api('feed',id)).code,409)
    writeFileSync(file,'{}')
    assert.equal((await service.api('mist')).code,503)
    assert.equal(readFileSync(file,'utf8'),'{}')
  } finally { await service.stop() }
})

test('Fehlender oder beschädigter Pflichtspielstand sperrt jede Neugründung', async t=>{
  const file=workspace(t)
  for (const raw of [null,'{',JSON.stringify(found(start))]) {
    if (raw) writeFileSync(file,raw)
    const service=await launch(file)
    try {
      assert.equal((await service.api()).code,503)
      assert.equal((await service.api('start')).code,503)
      assert.equal(existsSync(file)?readFileSync(file,'utf8'):null,raw)
    } finally { await service.stop() }
  }
})

test('Heidearena, lokale Pflege und Aktionskennungen überstehen einen Dienstneustart',async t=>{
  const file=workspace(t),id=randomUUID()
  const s=found(Date.now())
  delete s.modules
  advance(s,s.time)
  delete s.modules
  atomicWrite(file,encode(s))
  let service=await launch(file)
  try {
    assert.equal((await service.api()).body.modules.heath.connected,false)
    const result=await service.api('attach',id)
    assert.equal(result.code,200)
    assert.equal(result.body.modules.heath.connected,true)
    await service.api('heathMist')
    const before=await service.api('drain')
    await service.stop()
    service=await launch(file)
    const after=await service.api('attach',id)
    assert.equal(after.code,200)
    assert.deepEqual(after.body.modules,before.body.modules)
    assert.deepEqual(after.body.ants,before.body.ants)
    assert.equal(after.body.food,before.body.food)
    assert.deepEqual(after.body.runs,before.body.runs)
    assert.equal(after.body.modules.heath.moisture,50)
    assert.equal((await service.api('detach')).body.modules.heath.connected,false)
    assert.equal((await service.api('heathMist')).code,409)
  } finally {await service.stop()}
})

test('Bericht über Server bleibt beim Lesen stabil. Archivdefekt lässt die Kolonie weiterlaufen',async t=>{
  const file=workspace(t)
  const s=found(Date.now()-10*60000)
  atomicWrite(file,encode(s))
  let service=await launch(file)
  try {
    const id=randomUUID()
    const first=await service.api('mist',id)
    const result=await service.api('observations')
    assert.ok(result.body.archiveSaved)
    assert.equal(result.body.snapshot,undefined)
    assert.ok(result.body.archive.samples.length>=3)
    assert.equal(result.body.archive.events.filter(e=>e.type==='mist').length,1)
    const after=await service.api()
    if(after.body.time===first.body.time)assert.equal(after.body.snapshot,first.body.snapshot)
    await service.stop()
    service=await launch(file)
    await service.api('mist',id)
    assert.equal((await service.api('observations')).body.archive.events.filter(e=>e.type==='mist').length,1)
    await service.stop()
    writeFileSync(file+'.observations.gz','defekt')
    service=await launch(file)
    const fresh=await service.api('observations')
    assert.equal(fresh.code,200)
    assert.ok(fresh.body.archive.from>s.start)
    assert.equal((await service.api('water')).code,200)
  } finally {await service.stop()}
})
