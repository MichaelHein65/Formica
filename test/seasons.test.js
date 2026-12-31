import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,care,day,found,minute,status,temperature} from '../simulation.js'
import {postponeWinter,stepYear,yearAt} from '../seasons.js'
import {encode,decode} from '../storage.js'
import {cropCapacity} from '../nutrition.js'
const at=(month,date=1,year=2027)=>Date.UTC(year,month-1,date,11)
const batch=(time,stage=1)=>({laid:time-2*day,stage,count:1,progress:.25,factor:1,place:stage===1?'larvae':'eggRoom'})
const tend=(s,days)=>{
  for(let i=0;i<days;i++){
    advance(s,s.time+day)
    if(s.water<50)care(s,'water')
    if(s.moisture<60)care(s,'mist')
    if(!yearAt(s).resting && s.food<55)care(s,'feed')
  }
}

test('Vier Jahreszeiten, Schaltjahr, Tageslänge und stetiger Temperaturübergang',()=>{
  const jan=yearAt({time:at(1)}),jun=yearAt({time:at(6,21)})
  assert.deepEqual([1,4,7,10].map(m=>yearAt({time:at(m)}).phase),['winter','spring','summer','autumn'])
  assert.ok(jan.daylight<9 && jun.daylight>16)
  assert.ok(temperature(at(1))<7 && temperature(at(7))>23)
  assert.ok(yearAt({time:at(2,29,2028)}).resting)
  for(const month of [1,4,6,9,11]){
    const t=Date.UTC(2027,month-1,1)-3600000
    assert.ok(Math.abs(temperature(t)-temperature(t-minute))<.02)
  }
  assert.ok(yearAt({time:at(8,25)}).laying<.4)
  assert.equal(yearAt({time:at(9)}).laying,0)
})

test('Winterruhe hält Larven, Eiablage und Sammelfahrten an. Wasser und Reserven sinken weiter',()=>{
  const s=found(at(12)),initial=s.cycle.fat,budget=s.eggBudget
  s.brood.push(batch(s.time))
  s.food=0
  advance(s,s.time+12*day)
  const v=status(s,s.time)
  assert.equal(s.brood[0].progress,.25)
  assert.equal(s.eggBudget,budget)
  assert.ok(v.ants.every(a=>a.task===null))
  assert.equal(s.trips,0)
  assert.ok(v.durations.every(d=>d===null))
  assert.ok(s.water<40 && s.moisture<68 && s.cycle.fat<initial)
  assert.equal(v.health,100)
  assert.equal(v.forecast.food.due,null)
  assert.ok(!v.forecast.alerts.some(a=>a.spot==='feed'||a.spot==='nursery'))
  s.water=0
  advance(s,s.time+day)
  assert.ok(s.health<100)
  assert.equal(status(s,s.time).forecast.alerts[0].spot,'water')
})

test('Winterliche Verluste verringern die Speichergrenze ohne negative Kröpfe',()=>{
  const s=found(at(1))
  advance(s,s.time)
  for(const {ant} of s.adults)ant.crop=1.25
  s.adults[1].ant.crop=1.249999
  s.supply.crop=cropCapacity(s)-.000001
  s.adults[0].death=s.time+minute
  advance(s,s.time+minute)
  assert.equal(s.workers,19)
  assert.ok(s.supply.crop<=cropCapacity(s))
  assert.ok(s.adults.every(a=>a.ant.crop>=0 && a.ant.crop<=1.25))
  assert.deepEqual(decode(encode(s)),JSON.parse(JSON.stringify(s)))
})

test('Ein regulärer Herbst baut die Winterreserve ausschließlich mit Nahrung auf',()=>{
  const a=found(at(9,8)),b=found(a.time)
  b.food=0
  advance(a,a.time+day)
  advance(b,b.time+day)
  assert.ok(a.cycle.fat>0 && a.food<35)
  assert.equal(b.cycle.fat,0)
  assert.equal(a.brood.length,0)
  assert.ok(a.trips>0)
})

test('Jahreswechsel, Nachlauf und Neustart erhalten Ruhe und Entwicklung identisch',()=>{
  const a=found(at(12,29)),b=decode(encode(a))
  advance(a,a.time+6*day)
  for(let i=0;i<6;i++)advance(b,b.time+day)
  assert.deepEqual(a,b)
  b.cycle.fat=1.5
  assert.throws(()=>encode(b),/Jahreszyklus/)
})

test('Bestehender aktiver Winterspielstand schließt die Eiphase ab und kühlt ohne Sprung ab',()=>{
  const s=found(at(12,30,2026))
  delete s.cycle
  s.brood.push(batch(s.time,0))
  const laid=s.brood[0].laid
  advance(s,s.time)
  advance(s,s.time)
  assert.equal(s.journal.filter(e=>e.message.includes('Wintervorbereitung')).length,1)
  assert.equal(s.cycle.phase,'prepare')
  assert.ok(status(s,s.time).temp>23)
  tend(s,22)
  assert.equal(s.cycle.phase,'cooling')
  assert.equal(s.brood.length,1)
  assert.equal(s.brood[0].stage,1)
  const copy=decode(encode(s)),progress=s.brood[0].progress
  tend(copy,22)
  assert.equal(copy.cycle.phase,'winter')
  assert.ok(copy.cycle.fat>.7)
  assert.equal(copy.brood[0].progress,progress)
  assert.equal(copy.brood[0].laid,laid)
  assert.equal(copy.health,100)
  assert.equal(copy.journal.filter(e=>e.message.includes('Winterruhe.')).length,1)
})

test('Kolonieaufbau erhält Brut und Legefortschritt und überspringt genau einen Winter',()=>{
  const s=found(at(12,30,2026))
  assert.throws(()=>postponeWinter(s),/Wintervorbereitung/)
  delete s.cycle
  advance(s,s.time)
  s.brood.push(batch(s.time,0))
  s.eggBudget=.1
  const prior=structuredClone(s)
  postponeWinter(s)
  assert.throws(()=>postponeWinter(s),/Wintervorbereitung/)
  assert.deepEqual({...s,cycle:prior.cycle,journal:s.journal.slice(1)},prior)
  const copy=decode(encode(s))
  assert.equal(copy.cycle.buildUntil,Date.UTC(2027,4,31,23))
  assert.equal(status(copy,copy.time).season.label,'Kolonieaufbau')
  advance(s,s.time+3*day)
  for(let i=0;i<3;i++)advance(copy,copy.time+day)
  assert.deepEqual(copy,s)
  assert.ok(copy.brood.length>1 && copy.brood[0].progress>.25)
  for(const time of [at(1),at(3),at(4),copy.cycle.buildUntil-minute]){
    copy.time=time
    const year=stepYear(copy,()=>{})
    assert.deepEqual([year.phase,year.laying,year.growth,year.storing],['build',1,1,false])
  }
  const temp=temperature(copy.time,yearAt(copy))
  advance(copy,copy.time+minute)
  assert.equal(copy.cycle.phase,'summer')
  assert.equal(copy.cycle.buildUntil,undefined)
  assert.ok(Math.abs(status(copy,copy.time).temp-temp)<.02)
  copy.time=at(8,20)
  assert.ok(stepYear(copy,()=>{}).laying<1)
  copy.time=at(11)
  assert.ok(stepYear(copy,()=>{}).resting)
  assert.equal(copy.cycle.phase,'winter')
  assert.equal(yearAt(copy).laying,0)
  copy.cycle.buildUntil=at(6,1,2028)
  assert.throws(()=>encode(copy),/Jahreszyklus/)
})

test('Frühlingswärme beendet Diapause schrittweise und die Königin legt wieder Eier',()=>{
  const s=found(at(3,31))
  s.brood.push(batch(s.time))
  tend(s,12)
  assert.equal(s.brood[0].progress,.25)
  assert.equal(s.trips,0)
  tend(s,35)
  assert.ok(s.trips>0)
  assert.ok(s.brood[0].progress>.25)
  assert.ok(s.brood.some(b=>b.stage===0))
  assert.equal(s.health,100)
})
