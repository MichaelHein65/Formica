import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,care,found,minute,status} from '../simulation.js'
import {decode,encode} from '../storage.js'
import {bridges,heathKeys,inHeath,complete,galleries} from '../web/modules.js'
import {position,timeline,sites} from '../web/trails.js'

const start=Date.UTC(2026,6,1)
function colony(n=20){
  const s=found(start)
  while(s.adults.length<n)s.adults.push({...s.adults.at(-1)})
  s.workers=n
  advance(s,start)
  return s
}

test('Beide Brücken, Hin- und Rückweg, Reservierung, Räumung und Wiederanschluss',()=>{
  const s=colony()
  care(s,'attach')
  let task,scout
  for(let i=1;i<=180 && !task;i++){
    advance(s,s.time+minute)
    scout=s.adults.find(x=>heathKeys.includes(x.ant.task?.path[x.ant.task.goal]))?.ant
    task=scout?.task
  }
  assert.ok(task)
  const times=timeline(task)
  for(const bridge of Object.values(bridges)){
    const forward=bridge.nodes.join(' '),reverse=bridge.nodes.slice().reverse().join(' ')
    assert.ok(task.path.join(' ').includes(forward))
    assert.ok(task.path.join(' ').includes(reverse))
    for(const key of bridge.nodes){
      for(const index of [task.path.indexOf(key),task.path.lastIndexOf(key)]){
        const {p}=position(scout,times[index])
        assert.ok(p.every((v,k)=>Math.abs(v-sites[key][k])<1e-5))
      }
    }
  }
  assert.ok(status(s,s.time).reservations)
  assert.throws(()=>care(s,'detach'),/belegt/)
  care(s,'drain')
  const resumed=decode(encode(s))
  advance(resumed,resumed.time+30*minute)
  for(let i=0;i<30;i++)advance(s,s.time+minute)
  assert.deepEqual(s,resumed)
  assert.equal(status(s,s.time).reservations,0)
  assert.ok(s.life.visits.heath)
  const moisture=s.modules.heath.moisture
  care(s,'detach')
  for(let i=0;i<90;i++){
    advance(s,s.time+minute)
    assert.ok(!s.adults.some(x=>x.ant.task?.path.some(inHeath)))
  }
  care(s,'attach')
  assert.equal(s.modules.heath.moisture,moisture)
  assert.equal(decode(encode(s)).modules.heath.connected,true)
})

test('Lokale Feuchte, bestehende Kolonie und Schutz vor unzulässigen Wegen',()=>{
  const s=colony()
  delete s.modules
  advance(s,s.time)
  const initial=s.moisture
  const wet=s.modules.meadow.moisture
  assert.throws(()=>care(s,'heathMist'))
  care(s,'attach')
  care(s,'heathMist')
  assert.equal(s.moisture,initial)
  assert.equal(s.modules.meadow.moisture,wet)
  assert.equal(s.modules.heath.moisture,50)
  care(s,'meadowMist')
  assert.equal(s.modules.meadow.moisture,wet+8)
  advance(s,s.time+minute)
  assert.ok(s.modules.heath.moisture<50 && s.modules.meadow.moisture<wet+8)
  s.modules.heath.moisture=-1
  assert.throws(()=>encode(s),/Becken/)
  s.modules.heath.moisture=42
  s.modules.heath.connected=false
  s.adults[0].ant.memory=['east','eastPort']
  assert.throws(()=>encode(s),/Verhalten/)
})

test('250 unabhängige Arbeiterinnen erweitern den Bau bei Platzbedarf und nutzen ihn',()=>{
  const s=colony(250)
  assert.equal(status(s,start).ants.length,250)
  assert.equal(new Set(s.adults.map(a=>a.ant.id)).size,250)
  assert.ok(s.adults.some(x=>x.ant.task?.job==='dig'))
  advance(s,start+240*minute)
  const copy=decode(encode(s))
  advance(copy,start+1100*minute)
  advance(s,start+1100*minute)
  assert.deepEqual(s,copy)
  assert.ok(galleries.every(g=>complete(s,g)))
  assert.ok(s.adults.some(x=>x.ant.task?.path.some(k=>k.startsWith('lowerNursery')||k.startsWith('lowerVault'))))
  assert.equal(decode(encode(s)).workers,250)
  const small=colony()
  advance(small,start+180*minute)
  assert.equal(small.modules.forest.lowerNursery,0)
})
