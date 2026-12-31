import test from 'node:test'
import assert from 'node:assert/strict'
import { found, advance, status, day, minute, care } from '../simulation.js'
import { forecast, waterRate } from '../forecast.js'
import { decode, encode } from '../storage.js'

const start=Date.UTC(2026,6,12,10)
const create=()=>found(start)
const issue=(s,spot)=>forecast(s).alerts.find(a=>a.spot===spot)

test('Leere Futterschale und fehlender Zucker haben unterschiedliche Priorität',()=>{
  const s=create()
  s.food=0
  s.supply.crop=19
  assert.equal(issue(s,'feed').level,2)
  assert.ok(forecast(s).sugarHours>24)
  s.supply.crop=0
  assert.equal(issue(s,'feed').level,3)
  assert.equal(forecast(s).sugarHours,0)
  assert.equal(s.food,0)
  assert.equal(s.journal.length,1)
})

test('Unabhängige Ursachen für Brut, Königin, Feuchtigkeit und Wasser werden priorisiert',()=>{
  const s=create()
  s.food=100
  s.supply.crop=20
  s.moisture=50
  s.water=0
  s.reserve=8
  s.brood.push({count:2,stage:1,progress:0,factor:1})
  const hints=forecast(s).alerts
  assert.deepEqual(hints.map(h=>h.spot),['water','mist','nursery','nest'])
  assert.match(hints[2].title,/Eiweiß/)
  s.supply.queenProtein=true
  s.moisture=37
  assert.equal(issue(s,'mist').level,3)
  assert.equal(issue(s,'nursery'),undefined)
  care(s,'water')
  assert.equal(issue(s,'water'),undefined)
  assert.equal(issue(s,'mist').level,3)
})

test('Vorwarnung vor 25 % und 52 %, Pflege setzt die Vorhersage zurück',()=>{
  const s=create()
  Object.assign(s,{water:29,moisture:54,food:32})
  s.supply.crop=19
  for(const [spot,key] of [['water','water'],['mist','moisture'],['feed','food']]) {
    assert.equal(issue(s,spot).level,1)
    assert.ok(forecast(s)[key].due[0]<=24)
    care(s,spot)
    assert.equal(issue(s,spot),undefined)
    assert.ok(forecast(s)[key].due[0]>24)
  }
})

test('Pflege und Transporte verfälschen den gemessenen Tagesverbrauch nicht',()=>{
  const s=create()
  advance(s,start+60*minute)
  const before=structuredClone(s.usage)
  assert.ok(35-s.food>10)
  assert.ok(before[0].food<1)
  care(s,'feed')
  care(s,'water')
  care(s,'mist')
  assert.deepEqual(s.usage,before)
  advance(s,start+2*day)
  const f=forecast(s)
  assert.equal(s.usage.length,24)
  assert.equal(f.minutes,1440)
  assert.ok(Math.abs(f.water.rate-waterRate(20))<1e-8)
  assert.ok(Math.abs(f.moisture.rate-2.6)<1e-8)
  assert.ok(f.food.rate>12 && f.food.rate<15)
  assert.deepEqual(f,forecast(decode(encode(s))))
  assert.equal(status(s,s.time).usage,undefined)
  assert.throws(()=>encode({...s,usage:[{minutes:-1}]}))
})

test('Der zukünftige Bedarf einer versorgten Jungkolonie liegt im prognostizierten Bereich',()=>{
  const s=create()
  care(s,'water')
  care(s,'feed')
  advance(s,start+day)
  const f=forecast(s)
  const remaining=new Map([['food',25],['moisture',52],['water',25]])
  for(let hour=1;hour<=24*16 && remaining.size;hour++) {
    advance(s,s.time+60*minute)
    for(const [key,limit] of remaining) {
      if(s[key]>limit)continue
      const [early,late]=f[key].due
      assert.ok(hour>=early && hour<=late+1,key+' '+hour+' h außerhalb '+early+'–'+late)
      remaining.delete(key)
      // Keep other resources from affecting the measurement after crossing.
      care(s,{food:'feed',water:'water',moisture:'mist'}[key])
    }
  }
  assert.equal(remaining.size,0)
})

test('Keine automatische Pflege, keine Prognose nach dem Erlöschen oder vor der Gründung',()=>{
  const s=create()
  const original=structuredClone(s)
  forecast(s)
  assert.deepEqual(s,original)
  assert.equal(status(null,start).forecast,null)
  advance(s,start+30*day)
  assert.equal(s.health,0)
  assert.equal(status(s,s.time).forecast,null)
})
