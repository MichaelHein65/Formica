import {test} from 'node:test'
import assert from 'node:assert/strict'
import {found,advance,care,day,minute} from '../simulation.js'
import {observe} from '../observations.js'
import {encode,decode} from '../storage.js'
import {markStrength} from '../nutrition.js'
import {dropCapacity} from '../web/sources.js'
const start=Date.UTC(2026,6,1)
test('Zuckertropfen gibt kein Eiweiß und ist getrennt von Schale und Tränke',()=>{
  const s=found(start),a=observe(s)
  s.food=0
  care(s,'drop')
  assert.throws(()=>care(s,'drop'))
  assert.equal(s.water,40)
  advance(s,start+90*minute)
  assert.equal(s.drop,0)
  assert.equal(s.food,0)
  assert.equal(s.supply.protein,0)
  assert.ok(a.deliveries.every(r=>r.source==='cliff' && r.kind==='sugar'))
  assert.ok(Math.abs(a.deliveries.reduce((n,r)=>n+r.amount,0)-dropCapacity)<1e-8)
  care(s,'drop')
  assert.equal(s.drop,dropCapacity)
  assert.throws(()=>encode({...s,drop:7}))
})
test('Beide Futterwege werden erinnert, mit Neustart und Nachlauf bleibt die Bilanz gleich',()=>{
  const s=found(start),a=observe(s)
  care(s,'drop')
  advance(s,start+3*minute)
  const copy=decode(encode(s))
  for(let i=4;i<=1440;i++)advance(s,start+i*minute)
  advance(copy,start+day)
  assert.deepEqual(copy,s)
  const ant=s.adults.find(x=>x.ant.memory && x.ant.dropMemory)?.ant
  assert.ok(ant)
  assert.equal(ant.memory.at(-1),'sap')
  assert.equal(ant.dropMemory.at(-1),'cliff')
  const rows=a.deliveries.filter(r=>r.kind==='sugar' && r.id===ant.id)
  assert.equal(new Set(rows.map(r=>r.source)).size,2)
  assert.ok(a.deliveries.every(r=>r.kind!=='protein' || r.source==='sap'))
  assert.ok(Math.abs(dropCapacity-s.drop-a.deliveries.filter(r=>r.source==='cliff').reduce((n,r)=>n+r.amount,0))<1e-8)
  ant.dropMemory=['hub','cliff']
  assert.throws(()=>encode(s))
})
test('Volumen verändert die Häufigkeit, die Stärke bleibt bei gleicher Koloniegröße konstant',()=>{
  const sample=n=>Array.from({length:100},(_,i)=>markStrength(n,(i+.5)/100,20)).filter(Boolean)
  const small=sample(.65),large=sample(6.5)
  assert.ok(large.length>small.length && small.length>0)
  assert.equal(new Set([...small,...large]).size,1)
})
