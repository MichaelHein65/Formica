import test from 'node:test'
import assert from 'node:assert/strict'
import { found, advance, minute, day, status, care } from '../simulation.js'
import { decode, encode } from '../storage.js'
import { sites, position, timeline, workerAt, edgeId, edges } from '../web/trails.js'

const start=Date.UTC(2026,6,1)
test('Eigene Identitäten, Ortskenntnis und wechselnde Aufgaben auf beiden Seiten der Röhre',()=>{
  const s=found(start), roles=new Map()
  let emptyReturn=false,climbed=false,otherSide=false
  for(let i=0;i<720;i++){
    advance(s,start+i*minute)
    const snapshot=status(s,s.time)
    for(const [index,a] of snapshot.ants.entries()) {
      if(!roles.has(a.id))roles.set(a.id,new Set())
      const m=a.task
      if(!m)continue
      roles.get(a.id).add(m.job)
      const times=timeline(m)
      assert.equal(times[m.goal],m.reach)
      for(let j=1;j<m.path.length;j++){
        const edge=edges[edgeId(m.path[j-1],m.path[j])]
        assert.ok(edge)
        assert.ok(times[j]>=times[j-1])
        if(m.job==='search' && edge.type.startsWith('branch'))climbed=true
      }
      if(m.job==='search' && !m.cargo && m.path.includes('across')){
        const at=times[m.path.indexOf('across')]
        const ant=workerAt(snapshot,index,start+at*1000)
        assert.ok(Math.abs(ant.p[0]-19)<.001)
        otherSide=true
        emptyReturn ||= position(a,m.end-.01).returning
      }
    }
  }
  assert.equal(roles.size,20)
  assert.ok([...roles.values()].every(jobs=>jobs.size>=3))
  assert.ok(emptyReturn && climbed && otherSide)
  assert.ok(s.adults.some(({ant})=>ant.memory && ant.experience))
  assert.ok(s.adults.some(({ant})=>Object.keys(ant.deadEnds).length))
  assert.ok(s.life.contacts && s.life.exchanges && s.life.dump)
})

test('Individuelle Kröpfe erhalten die Zuckerbilanz. Eine verlassene Duftspur verblasst.',()=>{
  const s=found(start)
  advance(s,start+30*minute)
  const before=Object.values(s.life.trails)
  assert.ok(before.length>0)
  s.food=0
  for(let i=31;i<=300;i++){
    advance(s,start+i*minute)
    const total=s.adults.reduce((n,a)=>n+a.ant.crop,0)
    assert.ok(Math.abs(total-s.supply.crop)<1e-8)
  }
  assert.deepEqual(s.life.trails,{})
  care(s,'feed')
  advance(s,start+340*minute)
  assert.ok(s.life.found)
})

test('Ausflüge, soziale Kontakte und Transport bleiben über Neustart und Nachlauf identisch',()=>{
  const s=found(start)
  advance(s,start+3*minute)
  const copy=decode(encode(s))
  for(let i=4;i<=1440;i++)advance(s,start+i*minute)
  advance(copy,start+day)
  assert.deepEqual(copy,s)
  const ant=copy.adults[0].ant
  ant.memory=['hub','sap']
  assert.throws(()=>encode(copy),/Verhaltenszustand/)
})

test('Gezielter Bruttransport mit genau einem getragenen Ei und Zielwechsel nach Feuchteänderung',()=>{
  const s=found(start)
  s.brood.push({count:1,stage:0,progress:.1,factor:1,laid:start})
  advance(s,start)
  const carrier=s.adults.find(x=>x.ant.task?.job==='sort').ant
  assert.equal(position(carrier,carrier.task.take+.01).load,'brood')
  assert.equal(position(carrier,carrier.task.drop+.01).load,undefined)
  advance(s,start+3*minute)
  assert.equal(s.brood[0].place,'eggRoom')
  s.moisture=82
  advance(s,start+8*minute)
  assert.equal(s.brood[0].place,'eggRoom')
  advance(s,start+35*minute)
  assert.equal(s.brood[0].place,'pupae')
  assert.equal(s.brood.length,1)
  assert.equal(s.life.moves,2)
  s.moisture=68
  advance(s,start+70*minute)
  assert.equal(s.brood[0].place,'eggRoom')
  assert.equal(s.brood[0].laid,start)
  assert.equal(s.life.moves,3)
})

test('Neue Arbeiterinnen übernehmen keine Identität oder Erinnerung einer verstorbenen Arbeiterin',()=>{
  const s=found(start)
  advance(s,start)
  const gone=s.adults[0].ant.id,rest=s.adults.slice(1).map(a=>a.ant.id)
  s.adults[0].death=start+minute
  s.brood.push({stage:2,factor:1,count:1,progress:.999999,laid:start})
  advance(s,start+minute)
  const ids=s.adults.map(a=>a.ant.id)
  assert.ok(!ids.includes(gone))
  assert.ok(rest.every(id=>ids.includes(id)))
  assert.equal(ids.length,20)
  assert.equal(s.adults.find(a=>a.ant.id===21).ant.experience,0)
  assert.ok(encode(s))
})

test('Wege haben zusammenhängende Oberflächen, die Außenquote reagiert auf Hunger',()=>{
  for(const e of Object.values(edges)){
    assert.deepEqual(e.points[0],sites[e.a])
    assert.deepEqual(e.points.at(-1),sites[e.b])
    assert.ok(e.length>0)
  }
  function count(hungry){
    const s=found(start)
    if(hungry)s.food=0
    let outside=0
    for(let i=0;i<180;i++){
      advance(s,start+i*minute)
      if(i<60)continue
      const n=s.adults.filter(({ant})=>position(ant,i*60+32).p[1]>=0).length
      assert.ok(n<=8)
      outside+=n
    }
    return outside
  }
  assert.ok(count(true)>count(false))
})

test('An der Schale haben gleichzeitige Sammlerinnen getrennte Plätze und stetige Wege',()=>{
  const s=found(start)
  let shared=false
  for(let i=0;i<45;i++){
    advance(s,start+i*minute)
    const seated=s.adults.map(x=>x.ant).filter(a=>a.task?.seat!=null)
    if(seated.length>1)shared=true
    assert.equal(new Set(seated.map(a=>a.task.seat)).size,seated.length)
    for(const a of seated){
      const m=a.task
      const center=position(a,m.reach+.01).p
      assert.ok(Math.abs(Math.hypot(center[0]-37,center[2]-7)-1.42)<.001)
      for(const t of [m.reach-.001,m.take+.001]){
        const p=position(a,t).p
        assert.ok(Math.hypot(...p.map((x,k)=>x-center[k]))<.01)
      }
    }
  }
  assert.ok(shared)
})

test('Brutpflege behält ihre Zuordnung und den Entwicklungsstand über einen Neustart',()=>{
  const s=found(start), seen=new Set()
  s.brood=['eggRoom','larvae','pupae'].map((place,stage)=>({
    place,stage,count:1,laid:start-1000*(stage+1),progress:.2,factor:1
  }))
  for(let i=0;i<180;i++){
    advance(s,start+i*minute)
    const snapshot=status(s,s.time)
    const tasks=snapshot.ants.map(a=>a.task).filter(m=>m?.job==='care'||m?.job==='sort')
    assert.equal(new Set(tasks.map(m=>m.egg)).size,tasks.length)
    for(const m of tasks){
      const site=snapshot.broodSites.find(b=>b.laid===m.egg)
      assert.ok(site)
      if(m.job!=='care')continue
      assert.equal(m.path[m.goal],site.place)
      assert.equal(site.progress,s.brood.find(b=>b.laid===m.egg).progress)
      if(!seen.has(site.stage)){
        const resumed=status(decode(encode(s)),s.time)
        assert.deepEqual(resumed.broodSites,snapshot.broodSites)
        assert.ok(resumed.ants.some(a=>a.task?.egg===m.egg))
        seen.add(site.stage)
      }
    }
  }
  assert.deepEqual([...seen].sort(),[0,1,2])
})

test('Ein Ei am bisherigen Ablageplatz wird nach dem Laden über den Seitengang umgetragen',()=>{
  const old=found(start)
  old.brood.push({place:'eggs',stage:0,count:1,laid:start,progress:.1,factor:1})
  const s=decode(encode(old))
  advance(s,start)
  const {task}=s.adults.find(x=>x.ant.task?.job==='sort').ant
  assert.deepEqual(task.path.slice(task.goal-3,task.goal+1),['eggs','split','eggBend','eggRoom'])
  assert.equal(s.brood[0].place,'eggs')
  assert.ok(task.drop>task.take)
  const resumed=decode(encode(s))
  advance(resumed,start+4*minute)
  const saved=decode(encode(resumed))
  assert.equal(saved.brood.length,1)
  assert.equal(saved.brood[0].laid,start)
  assert.equal(saved.brood[0].place,'eggRoom')
  assert.equal(saved.life.moves,1)
})
