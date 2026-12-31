import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, care, status, found, minute, day, upgrade } from '../simulation.js'
const start = Date.UTC(2026,6,1)
test('Keine Uhr und kein Tagebuch vor der Gründung',()=>{
  const ready=status(null,start)
  assert.equal(ready.started,false)
  assert.deepEqual(ready.journal,[])
})
test('Echtzeit bleibt bei Neustart, Unterbrechung und rückwärts gestellter Uhr konsistent',()=>{
  const a=found(start), b=found(start)
  for(let t=0;t<6*day;t+=117*minute+42) advance(a,start+t)
  advance(a,start+6*day)
  advance(b,start+6*day)
  const saved=JSON.parse(JSON.stringify(b))
  advance(saved,start-10*day)
  assert.deepEqual(a,saved)
})
test('Unversorgte Kolonie erlischt und bleibt erloschen',()=>{
  const s=found(start)
  advance(s,start+30*day)
  assert.equal(s.health,0)
  assert.throws(()=>care(s,'mist'))
  assert.match(s.journal[0].message,/erloschen/)
})
function maintained(n) {
  const s=found(start)
  for(let i=1;i<=n;i++) {
    advance(s,start+i*day)
    if(s.moisture<60) care(s,'mist')
    if(s.established && s.water<40) care(s,'water')
    if(s.established && s.food<40) care(s,'feed')
  }
  return s
}
test('Königin und 20 Arbeiterinnen, die Brut durchläuft alle Stadien',()=>{
  const colony=found(start)
  assert.equal(colony.workers,20)
  assert.equal(colony.adults.length,20)
  care(colony,'feed')
  assert.equal(colony.food,100)
  for (const [i,n] of [3,30,50].entries()) assert.ok(status(maintained(n),start).stages[i]>0)
  assert.equal(maintained(40).workers,20)
  const s=maintained(75)
  assert.ok(s.workers>=32)
  assert.ok(s.health>85)
  assert.equal(s.established,true)
})
test('Nach der Gründung reicht Befeuchten allein nicht',()=>{
  const s=maintained(50)
  for (let i=51;i<=100&&s.health;i++) {
    advance(s,start+i*day)
    if(s.health && s.moisture<60) care(s,'mist')
  }
  assert.equal(s.health,0)
})
test('Pflege hat Grenzen und kann die Uhr nicht vorspulen',()=>{
  const s=found(start)
  care(s,'mist')
  assert.throws(()=>care(s,'mist'))
  care(s,'water')
  assert.throws(()=>care(s,'water'))
  assert.equal(s.time,start)
})
import { motion, paths, crossing, schedule, mmPerUnit } from '../web/routes.js'
test('Alten Stand mit Pflege und Tagebuch genau einmal übernehmen',()=>{
  const existing={start,time:start+minute*5,health:93,moisture:73,water:88,food:0,adults:[],
    workers:0,established:false,journal:[{at:start,message:'Befeuchtet'}]}
  upgrade(existing)
  upgrade(existing)
  assert.equal(existing.time,start+minute*5)
  assert.equal(existing.workers,20)
  assert.equal(existing.adults.length,20)
  assert.equal(existing.health,93)
  assert.equal(existing.water,88)
  assert.equal(existing.moisture,73)
  assert.equal(existing.journal[1].message,'Befeuchtet')
  assert.ok(existing.food>0)
})
test('Beide Rampen und die Röhre werden in beiden Richtungen lückenlos durchlaufen',()=>{
  for(const i of [0,2]) {
    const job=motion(i,0).job
    const path=paths[job]
    const first=path.indexOf(crossing[0])
    assert.deepEqual(path.slice(first,first+4),crossing)
    const visits=new Set()
    let last=motion(i,0).p
    for(let t=0;t<schedule(i).cycle;t+=.04) {
      const {p,returning}=motion(i,t)
      assert.ok(Math.hypot(...p.map((x,k)=>x-last[k]))<.29)
      last=p
      const [x,y,z]=p
      if(x< -4 || x>30)continue
      const j=x<=7?0:x<19?1:2
      visits.add(j+':'+returning)
      const [a,b]=crossing[j], [c,d]=crossing[j+1]
      assert.ok(Math.abs(y-(b+(x-a)*(d-b)/(c-a)))<1e-6)
      assert.ok(Math.abs(z-7)<.5)
    }
    assert.equal(visits.size,6)
  }
})
test('Eine leere Schale lässt gespeicherte Nahrung im Nest verfügbar',()=>{
  const s=found(start)
  s.food=0
  advance(s,start+minute*15)
  assert.equal(s.trips,0)
  assert.ok(s.reserve<65)
  const low=s.reserve
  care(s,'feed')
  assert.equal(s.reserve,low)
  advance(s,start+minute*90)
  assert.ok(s.trips>s.supply.meals)
  assert.ok(s.reserve>low)
  const previous=s.supply.crop, trips=s.trips, meals=s.supply.meals
  s.food=0
  advance(s,start+minute*540)
  assert.equal(s.trips,trips)
  assert.ok(s.supply.crop<previous)
  assert.ok(s.supply.meals>meals)
  assert.equal(s.health,100)
  assert.ok(s.reserve>low)
  const noWorkers=found(start)
  noWorkers.workers=0
  advance(noWorkers,start+minute*30)
  assert.equal(noWorkers.trips,0)
  assert.ok(noWorkers.reserve<65)
})
import {dailyRate} from '../biology.js'
test('Laufgeschwindigkeit, Aufnahme und Rückweg folgen Sekunden und realer Weglänge',()=>{
  let speed=0
  for(const i of [0,3,6,9,10,13,16,19]){
    const timing=schedule(i)
    assert.ok(timing.leave-timing.outbound>=58)
    assert.ok(timing.leave-timing.outbound<=92)
    const walked=paths.food.slice(1).reduce((sum,p,j)=>
      sum+Math.hypot(...p.map((x,k)=>x-paths.food[j][k])),0)
    assert.ok(Math.abs(timing.outbound*timing.speed-walked)<1e-6)
    speed+=timing.speed*mmPerUnit/8
  }
  assert.ok(speed>17 && speed<19)
})
test('Temperatur beeinflusst die Dauer aller drei Entwicklungsstadien',()=>{
  const days=temp=>[0,1,2].reduce((n,j)=>n+1/dailyRate(j,temp),0)
  assert.ok(days(22)>56 && days(22)<61)
  assert.ok(days(25)>39 && days(25)<44)
  assert.ok(days(20.5)>days(22))
})
test('Eier kommen einzeln in wechselnden Abständen, Pausen bleiben nach Neustart erhalten',()=>{
  const s=maintained(8)
  const eggs=s.brood.map(b=>b.laid)
  assert.ok(eggs.length>=6&&eggs.length<20)
  assert.ok(s.brood.every(b=>b.count===1))
  assert.ok(new Set(eggs.slice(1).map((t,i)=>t-eggs[i])).size>2)
  const copy=JSON.parse(JSON.stringify(s))
  advance(s,start+10*day)
  for(let n=1;n<=48;n++)advance(copy,start+(8+n/24)*day)
  assert.deepEqual(s,copy)
  assert.equal(new Set(s.adults.map(a=>a.death)).size,20)
})
test('Eine satte Königin erhält trotz Sammelerfolgen kein Futter',()=>{
  const s=found(start)
  s.reserve=94
  advance(s,start+60*minute)
  assert.ok(s.trips>10)
  assert.ok(s.supply.crop>0)
  assert.ok(s.reserve<94)
  assert.equal(s.supply.meals,0)
  assert.ok(s.food<35)
  assert.ok(s.supply.protein>0)
  const food=s.food
  advance(s,start+120*minute)
  assert.equal(s.food,food)
  assert.equal(s.supply.runs.length,0)
})
test('Eingelagerter Zucker geht bei der Fütterung von den Arbeiterinnen auf die Königin über',()=>{
  const s=found(start)
  s.food=0
  s.supply.crop=2
  advance(s,start+10*minute)
  assert.equal(s.supply.meals,1)
  assert.equal(s.trips,0)
  const stored=s.supply.crop+4*s.reserve/100
  const expected=2+4*.65-(20*.72+4*.28)*10/1440
  assert.ok(Math.abs(stored-expected)<1e-8)
})
test('Nur Eiweiß im Nest ermöglicht die normale Larvenentwicklung bei ausreichend Zucker',()=>{
  const s=found(start)
  s.supply.crop=10
  s.food=0
  s.brood.push({count:2,stage:1,factor:1,progress:0})
  const fed=structuredClone(s)
  fed.supply.protein=1
  advance(s,start+30*minute)
  advance(fed,start+30*minute)
  assert.ok(fed.brood[0].progress>s.brood[0].progress)
  assert.equal(status(s,s.time).larvaeFed,false)
  assert.equal(status(fed,fed.time).larvaeFed,true)
  assert.ok(fed.supply.protein<1)
})
test('Volle Kröpfe verhindern weitere Zuckertransporte',()=>{
  const s=found(start)
  s.supply.crop=25
  s.supply.protein=1
  advance(s,start+2*60*minute)
  assert.equal(s.trips,0)
  assert.equal(s.food,35)
  assert.ok(status(s,s.time).cropPercent<100)
})
test('Der letzte Transport erreicht das Nest trotz inzwischen leerer Schale und Neustart',()=>{
  const s=found(start)
  s.food=.01
  s.supply.protein=1
  advance(s,start+3*minute)
  const saved=JSON.parse(JSON.stringify(s))
  advance(saved,start+20*minute)
  advance(s,start+20*minute)
  assert.deepEqual(s,saved)
  assert.equal(s.food,0)
  assert.equal(s.trips,1)
})
test('Ein Wechsel vom alten Modell erfindet keine Vorräte oder Mahlzeiten',()=>{
  const old=found(start)
  old.trips=73
  old.reserve=89
  delete old.supply
  upgrade(old)
  assert.equal(old.supply.crop,0)
  assert.equal(old.supply.meals,0)
  assert.equal(old.reserve,89)
  assert.equal(old.trips,73)
  assert.equal(status(old,start).deliveries,0)
  const copy=structuredClone(old)
  upgrade(old)
  assert.deepEqual(old,copy)
})
