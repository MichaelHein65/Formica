// A reproducible, isolated way to inspect Phase 2 without a Pi connection.
import {spawn,execFile} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {found,advance,care,day,minute} from './simulation.js'
import {observe} from './observations.js'
import {writeArchive} from './archive.js'
import {encode,atomicWrite} from './storage.js'

export function prepareDemo(file,now=Date.now(),offer=false){
  const s=found(now-2*day)
  s.cycle={phase:'build',fat:0,buildUntil:now+14*day}
  s.brood.push({count:1,stage:0,progress:.1,factor:1,laid:s.start})
  const a=observe(s)
  if(offer)care(s,'drop')
  advance(s,s.time+day+360*minute)
  care(s,'mist')
  advance(s,now)
  const disk=encode(s)
  atomicWrite(file,disk)
  if(!writeArchive(file+'.observations.gz',disk,a))throw Error('Testarchiv konnte nicht angelegt werden.')
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const dir=mkdtempSync(join(tmpdir(),'formica-demo-')),file=join(dir,'demo.json')
  process.on('exit',()=>rmSync(dir,{recursive:true,force:true}))
  prepareDemo(file,Date.now(),true)
  const env={...process.env,PORT:'48974',HOST:'127.0.0.1',FORMICA_SAVE:file,FORMICA_DEMO:'1'}
  delete env.FORMICA_SOCKET
  const child=spawn(process.execPath,[fileURLToPath(new URL('./server.js',import.meta.url))],{env,stdio:['ignore','pipe','inherit']})
  child.stdout.once('data',msg=>{
    console.log(String(msg).trim())
    console.log('Testkolonie mit zwei Tagen Vorgeschichte. Zum Beenden Ctrl+C drücken.')
    if(process.argv.includes('--open'))execFile('open',['http://127.0.0.1:48974'],err=>{if(err)console.error(err.message)})
  })
  for(const signal of ['SIGINT','SIGTERM','SIGHUP'])process.on(signal,()=>child.kill())
  child.on('exit',code=>{process.exitCode=code??0})
}
