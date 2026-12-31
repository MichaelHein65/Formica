import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {found,advance,care,day,minute} from '../simulation.js'
import {observe} from '../observations.js'
import {readArchive,writeArchive,copyArchive} from '../archive.js'
import {encode,decode,daily,restore,atomicWrite} from '../storage.js'
import {windowStats,experiment,exportData,hour,months} from '../web/analysis.js'
import {dugSegments,digWork} from '../web/modules.js'
const start=Date.UTC(2026,6,1)
function colony(){
  const s=found(start)
  s.brood.push({count:1,stage:0,progress:.1,factor:1,laid:start})
  return s
}
test('Archiv hat keinen Einfluss auf Koloniezustand, Erstablage und Umlagerung getrennt',()=>{
  const s=colony(),control=colony(),a=observe(s)
  for(const x of [s,control]){
    advance(x,start+5*minute)
    care(x,'mist')
    advance(x,start+120*minute)
  }
  assert.deepEqual(s,control)
  assert.equal(a.samples.length,25)
  assert.deepEqual(a.events.filter(e=>['first','mist','move'].includes(e.type)).map(e=>e.type),['first','mist','move'])
  const m=a.events.find(e=>e.type==='move')
  assert.ok(m.decision-m.since>=15*minute && m.drop>m.decision && m.at>=m.drop)
  assert.deepEqual(m.origin.brood,[1,0,0])
  assert.equal(m.source,'eggRoom')
  assert.equal(m.dest,'larvae')
  assert.ok(m.beforeDrop.origin.moisture>m.beforeDrop.target.moisture)
})
test('Separates Messarchiv überlebt Neustart, Nachlauf und defekte Datei',t=>{
  const dir=mkdtempSync(tmpdir()+'/fm-'),file=dir+'/test.gz'
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const s=colony(),a=observe(s)
  advance(s,start)
  const disk=encode(s)
  assert.equal(writeArchive(file,disk,a),true)
  const r=decode(disk),b=observe(r,readArchive(file,disk))
  advance(r,start+day)
  for(let i=1;i<=1440;i++)advance(s,start+i*minute)
  assert.deepEqual(s,r)
  assert.deepEqual(a,b)
  assert.equal(readArchive(file,encode(s)),undefined)
  writeFileSync(file,'?')
  assert.equal(readArchive(file,disk),undefined)
})
test('Sieben Tage Messwerte, Tagesübersichten bleiben erhalten',()=>{
  const s=found(Date.UTC(2027,0,1)),a=observe(s)
  advance(s,s.time+9*day)
  assert.equal(a.samples.length,2017)
  assert.equal(a.days.length,10)
  assert.ok(a.days[1].used>0)
})

test('Anfangsbestand, wiederholte Wechsel, neu gelegte Eier und Leerfenster',()=>{
  const a={start,from:start,until:start+day,samples:[{at:start,rooms:{queen:{brood:[0,0,0]}}}],events:[]}
  const add=(n,type,laid=n)=>a.events.push({at:start+n*minute,type,count:1,laid:start+laid*minute})
  add(1,'egg');add(2,'first',1);add(3,'move',1);add(4,'move',1);add(5,'egg');add(6,'move',5)
  for(let i=5;i<=60;i+=5)a.samples.push({at:start+i*minute,rooms:{queen:{brood:[2,0,0]}}})
  const stats=windowStats(a,start+minute,start+hour)
  assert.deepEqual([stats.n,stats.moved,stats.moves,stats.repeat,stats.first],[1,1,2,1,1])
  assert.equal(windowStats(a,start,start+hour).n,0)
  assert.equal(windowStats(a,start-minute,start).incomplete,true)
})
test('Vergleich am Vortag ohne Pflege, Lücken und Export mit UTC',()=>{
  const s=found(Date.UTC(2026,11,4,11)),a=observe(s)
  advance(s,s.time+2*day)
  care(s,'mist')
  const at=s.time
  assert.ok(experiment(a,at).windows[1].incomplete)
  advance(s,s.time+6*hour)
  assert.equal(experiment(a,at).control.at,at-day)
  a.samples.splice(-4,1)
  assert.ok(experiment(a,at).windows[1].incomplete)
  assert.equal(exportData(a).gaps.length,1)
  assert.match(exportData(a).untilISO,/Z$/)
})

test('Ei bleibt beim Schlupf, Umsortieren, Neustart und Tod zugeordnet',()=>{
  let s=colony(),a=observe(s)
  advance(s,start)
  assert.equal(a.workers[1].entered,start)
  for(let i=1;i<=3;i++){
    s.brood[0].progress=.99999999
    advance(s,s.time+minute)
    s=decode(encode(s))
    a=observe(s,JSON.parse(JSON.stringify(a)))
  }
  assert.deepEqual(a.lives[start].ids,[21])
  assert.equal(a.workers[21].laid,start)
  assert.deepEqual(a.lives[start].steps.filter(e=>!e.id).map(e=>e.type),['larva','pupa','hatch'])
  s.brood.push({count:1,stage:0,progress:.1,factor:1,laid:s.time})
  advance(s,s.time+day)
  assert.ok(a.workers[21].outside && a.workers[21].care)
  const worker=s.adults.find(x=>x.ant.id===21)
  worker.death=s.time+minute
  s.adults.sort((x,y)=>x.death-y.death)
  advance(s,worker.death)
  assert.equal(a.workers[21].death,s.time)
})
test('Ältere Sammelgelege bleiben bis zum Schlupf eine gemeinsame Geschichte',()=>{
  const s=colony()
  Object.assign(s.brood[0],{count:3,stage:2,progress:.99999999})
  const a=observe(s)
  advance(s,start+minute)
  assert.deepEqual(a.lives[start].ids,[21,22,23])
  assert.equal(a.lives[start].steps.at(-1).type,'hatch')
  assert.equal(Object.keys(a.lives).length,1)
  assert.equal(a.workers[23].laid,start)
})

test('Aushub entsteht nur für ganze Abschnitte und bleibt nach Neustart',()=>{
  const s=found(start),f=s.modules.forest
  f.lowerNursery=digWork-1
  assert.equal(dugSegments(s),0)
  f.lowerNursery++
  assert.equal(dugSegments(decode(encode(s))),1)
  f.lowerNursery=digWork*6
  f.lowerVault=digWork*6
  assert.equal(dugSegments(s),12)
})
test('Winter im Kalender, Aufbau im Nest, keine erfundene Ruhe',()=>{
  const s=found(Date.UTC(2026,11,31,20)),a=observe(s)
  s.cycle={fat:0,phase:'build',buildUntil:Date.UTC(2027,5,1)}
  advance(s,s.time+day)
  assert.deepEqual(months(a).map(m=>m.date),['2026-12','2027-01'])
  assert.equal(a.days[0].calendar,'winter')
  assert.equal(a.days[0].phase,'build')
  assert.deepEqual(a.winters,[])
})
test('Ruhebeginn, Ende und erster Ausflug und Ei im Frühjahr bleiben nach Neustart erhalten',()=>{
  let s=found(Date.UTC(2027,9,10)),a=observe(s)
  s.cycle.fat=1
  for(let i=0;i<220;i++){
    advance(s,s.time+day)
    if(s.moisture<57)care(s,'mist')
    if(s.water<30)care(s,'water')
    if(s.food<40)care(s,'feed')
    if(i===90){
      s=decode(encode(s))
      a=observe(s,JSON.parse(JSON.stringify(a)))
    }
  }
  const [w]=a.winters
  assert.ok(w.begin && w.begin<w.end && w.used>0 && w.endFat<w.initialFat)
  assert.ok(w.outside>=w.end && w.firstEgg>w.outside)
  assert.ok(months(a).length>6)
  assert.ok(a.samples.length<=2017)
})

test('Passendes Archiv begleitet einen Tagesstand bis zur Wiederherstellung',t=>{
  const dir=mkdtempSync(tmpdir()+'/fm-'),file=dir+'/s.json'
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const s=colony(),a=observe(s)
  advance(s,start+90*minute)
  const disk=encode(s)
  atomicWrite(file,disk)
  writeArchive(file+'.observations.gz',disk,a)
  const expected=structuredClone(a)
  const selected=daily(file)
  assert.ok(copyArchive(file,selected))
  care(s,'mist')
  atomicWrite(file,encode(s))
  assert.equal(copyArchive(selected,file),false)
  restore(file,selected)
  assert.ok(copyArchive(selected,file))
  assert.deepEqual(readArchive(file+'.observations.gz',disk),expected)
})
