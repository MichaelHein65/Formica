import test from 'node:test'
import assert from 'node:assert/strict'
import {found,advance,care,minute,day,status} from '../simulation.js'
import {chamberClimate,chooseMove} from '../climate.js'
import {develop,dailyRate} from '../biology.js'
import {decode,encode} from '../storage.js'
import {galleries,digWork} from '../web/modules.js'

const start=Date.UTC(2026,6,1)
const batch=(stage=0,place,laid=start)=>({count:1,stage,place,laid,progress:.1,factor:1})
test('Tiefere Kammern schwanken weniger und erreichen ihr Tagesmaximum später',()=>{
  const s=found(start)
  const hours=Array.from({length:24},(_,i)=>chamberClimate({...s,time:start+i*day/24}))
  const temps=id=>hours.map(h=>h[id].temp)
  const high=id=>Math.max(...temps(id))
  const low=id=>Math.min(...temps(id))
  const peak=id=>temps(id).indexOf(high(id))
  assert.ok(high('upper')-low('upper')>high('eggRoom')-low('eggRoom'))
  assert.ok(peak('eggRoom')>peak('upper'))
  for(const rooms of hours){
    assert.ok(rooms.eggRoom.moisture>rooms.larvae.moisture)
    assert.ok(rooms.larvae.moisture>rooms.pupae.moisture)
    assert.equal(rooms.lowerVault,undefined)
    assert.equal(rooms.queen.nursery,false)
  }
})

test('Wasser verteilt sich verzögert, auch über einen Neustart und einen Nachlauf',()=>{
  const wet=found(start),control=found(start)
  const before=chamberClimate(wet)
  care(wet,'mist')
  const after=chamberClimate(wet)
  assert.ok(Math.abs(before.eggRoom.moisture-after.eggRoom.moisture)<1e-10)
  const resumed=decode(encode(wet))
  advance(wet,start+30*minute)
  advance(control,start+30*minute)
  const delta=id=>chamberClimate(wet)[id].moisture-chamberClimate(control)[id].moisture
  assert.ok(delta('queen')>delta('eggRoom') && delta('eggRoom')>delta('pupae') && delta('pupae')>0)
  advance(wet,start+day)
  advance(resumed,start+day)
  assert.deepEqual(resumed,wet)
  assert.equal(status(wet,wet.time).mistTimes,undefined)
  wet.mistTimes=[wet.time+minute]
  assert.throws(()=>encode(wet),/Befeuchtung/)
})

test('Bei gleichem Nestklima wählen frische Brutstadien verschiedene Plätze',()=>{
  const s=found(start)
  for(const [stage,place] of ['eggRoom','larvae','pupae'].entries()){
    s.brood=[batch(stage)]
    assert.equal(chooseMove(s,chamberClimate(s),[]).dest,place)
  }
})

test('Temperatur allein kann zur Umlagerung führen. Kurzzeitige Vorteile verfallen',()=>{
  const s=found(start)
  s.brood=[batch(0,'eggRoom')]
  const rooms=chamberClimate(s)
  for(const r of Object.values(rooms))Object.assign(r,{temp:22,moisture:73})
  rooms.eggRoom.temp=25
  const choose=()=>chooseMove(s,rooms,[])
  assert.equal(choose(),undefined)
  s.time+=14*minute
  assert.equal(choose(),undefined)
  rooms.eggRoom.temp=22.2
  assert.equal(choose(),undefined)
  assert.equal(s.brood[0].candidate,undefined)
  rooms.eggRoom.temp=25
  assert.equal(choose(),undefined)
  const resumed=decode(encode(s))
  resumed.time+=15*minute
  assert.equal(chooseMove(resumed,rooms,[{task:{job:'care',egg:start}}]),undefined)
  const move=chooseMove(resumed,rooms,[])
  assert.equal(move.dest,'larvae')
  assert.equal(move.reason,'kühler')
  resumed.brood[0].candidate.room='lowerVault'
  assert.throws(()=>encode(resumed),/Kammerziel/)
})

test('Lokale Temperatur bestimmt den Fortschritt mit den unveränderten Entwicklungskurven',()=>{
  const s=found(start),rooms=chamberClimate(s)
  s.brood=[batch(0,'eggRoom'),batch(0,'pupae',start-1)]
  develop(s,rooms,false,()=>{})
  for(const b of s.brood)assert.equal(b.progress,.1+dailyRate(0,rooms[b.place].temp)/1440)
  assert.notEqual(s.brood[0].progress,s.brood[1].progress)
  assert.deepEqual([0,1,2].map(j=>(1/dailyRate(j,21.5)).toFixed(1)),['23.3','17.4','21.4'])
})

test('Nur fertige Brutkammern werden belegt, freie Kapazität entlastet volle Kammern',()=>{
  const s=found(start)
  const g=galleries[0]
  s.modules.forest[g.chamber]=g.points.length*digWork-1
  s.brood=[batch(0,'eggRoom',start-1),batch()]
  s.brood[0].count=32
  assert.ok(!chamberClimate(s).lowerNursery)
  s.modules.forest[g.chamber]++
  const rooms=chamberClimate(s)
  assert.ok(rooms.lowerNursery.nursery)
  assert.equal(chooseMove(s,rooms,[]).dest,'lowerNursery')
  assert.equal(status(s,start).chambers.lowerVault,undefined)
})

test('Kein Pendeln bei wechselnden, ähnlich guten Bedingungen',()=>{
  const s=found(start)
  s.brood=[batch(0,'eggRoom')]
  const rooms=chamberClimate(s)
  for(let i=0;i<240;i++){
    s.time+=minute
    rooms.eggRoom.moisture=73+(i%2?1:-1)
    rooms.larvae.moisture=73
    assert.equal(chooseMove(s,rooms,[]),undefined)
  }
})

test('Nach dem Befeuchten trägt eine einzige Pflegerin das Ei über den Gang an den trockeneren Platz',()=>{
  const s=found(start)
  s.brood.push(batch(0,'eggRoom'))
  advance(s,start)
  care(s,'mist')
  let carrier
  for(let i=1;i<=90;i++){
    advance(s,start+i*minute)
    const tasks=s.adults.map(a=>a.ant.task).filter(m=>m?.job==='sort')
    assert.ok(tasks.length<=1)
    if(!tasks.length)continue
    carrier=tasks[0]
    break
  }
  assert.ok(carrier)
  assert.equal(carrier.egg,start)
  assert.equal(carrier.reason,'trockener')
  assert.equal(s.brood[0].place,'eggRoom')
  assert.deepEqual(carrier.path.slice(carrier.goal-3,carrier.goal+1),['eggRoom','eggBend','split','larvae'])
  const copy=decode(encode(s))
  advance(copy,start+120*minute)
  assert.equal(copy.life.moves,1)
  assert.equal(copy.brood[0].place,'larvae')
  assert.equal(copy.brood[0].laid,start)
  assert.ok(copy.journal.some(e=>e.message.includes('Larvenkammer (trockener)')))
})
