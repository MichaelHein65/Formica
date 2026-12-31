import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import {gateway} from '../deploy/formica-app.mjs'

test('Private App-Schnittstelle erlaubt nur Besitzer, Lesezugriffe und bestätigbare Pflege',async t=>{
  const dir=mkdtempSync(tmpdir()+'/fm-app-')
  let last
  const mock=http.createServer((req,res)=>{last=req.headers;res.end('{}')})
  const api=gateway('user',dir+'/s')
  t.after(()=>{api.close();mock.close();rmSync(dir,{recursive:true,force:true})})
  await once(mock.listen(dir+'/s'),'listening')
  await once(api.listen(dir+'/a'),'listening')
  function run(key,headers={},method='GET'){
    return new Promise((resolve,reject)=>{
      http.request({socketPath:dir+'/a',method,path:'/api/'+key,headers:{'X-Formica-App':'2','Tailscale-User-Login':'user',...headers}},r=>{
        r.resume();resolve(r.statusCode)
      }).on('error',reject).end()
    })
  }
  assert.equal(await run('state',{'Tailscale-User-Login':'unknown'}),403)
  assert.equal(await run('state',{origin:'https://example.org'}),403)
  assert.equal(await run('state',{'X-Formica-App':''}),403)
  assert.equal(await run('state',{'X-Formica-Snapshot':'1'}),200)
  assert.equal(last['x-formica-snapshot'],undefined)
  assert.equal(await run('observations'),200)
  assert.equal(await run('restart',{},'POST'),404)
  assert.equal(await run('mist',{},'POST'),400)
  const id='00000000-0000-0000-0000-123456789abc'
  assert.equal(await run('water',{'X-Formica-Id':id},'POST'),200)
  assert.equal(last['x-formica-id'],id)
  assert.equal(last['x-formica'],'1')
})

import {spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {found} from '../simulation.js'
import {encode} from '../storage.js'

test('Mobile Pflege erreicht eine isolierte Kolonie genau einmal',async t=>{
  const dir=mkdtempSync(tmpdir()+'/fm-app-')
  const s=found(Date.now())
  s.water=70
  writeFileSync(dir+'/test.json',encode(s))
  const child=spawn(process.execPath,['server.js'],{env:{...process.env,
    FORMICA_SAVE:dir+'/test.json',FORMICA_SOCKET:dir+'/s',FORMICA_REQUIRE_SAVE:'1'}})
  const api=gateway('test',dir+'/s')
  t.after(async()=>{
    api.close()
    if(child.exitCode===null){child.kill();await once(child,'exit')}
    rmSync(dir,{recursive:true,force:true})
  })
  await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('Testserver beendet')})])
  await once(api.listen(dir+'/a'),'listening')
  const id=randomUUID()
  function send(key,action=false){
    return new Promise((resolve,reject)=>{
      http.request({socketPath:dir+'/a',method:action?'POST':'GET',path:'/api/'+key,
        headers:{'tailscale-user-login':'test','x-formica-app':'2','x-formica-id':id}},
        r=>{
          let raw=''
          r.on('data',d=>raw+=d)
          r.on('end',()=>resolve({code:r.statusCode,value:JSON.parse(raw)}))
        }).on('error',reject).end()
    })
  }
  assert.equal((await send('state')).value.water,70)
  const result=await send('water',true)
  assert.equal(result.code,200)
  assert.equal(result.value.water,100)
  assert.equal(result.value.snapshot,undefined)
  const repeated=await send('water',true)
  assert.equal(repeated.code,200)
  assert.equal(repeated.value.receipts.filter(r=>r.id===id).length,1)
  assert.equal((await send('mist',true)).code,409)
  const report=await send('observations')
  assert.equal(report.value.archive.start,s.start)
  assert.equal(report.value.archive.events.filter(e=>e.type==='water').length,1)
})
