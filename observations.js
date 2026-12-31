// Observation is optional, external to the saved simulation and has no RNG.
import {chamberClimate,roomOf} from './climate.js'
import {yearAt,calendarPhase} from './seasons.js'

const minute=60000,day=1440*minute
const observers=new WeakMap()
const round=x=>Math.round(x*100)/100
export const model='Formica 2.0'
export function observe(s,archive){
  const a=archive??{
    model,start:s.start,from:s.time,until:s.time,
    units:{time:'Unix ms UTC',day:'MEZ (UTC+01:00)',temp:'°C',moisture:'Modellpunkte (0–100)',water:'Prozentpunkte',fat:'%',amount:'Modellportionen',used:'Wasser in Prozentpunkten',mark:'Spurstärke je Abschnitt',brood:'Ei, Larve, Puppe (Anzahl)'},
    samples:[],winters:[],events:[],days:[],pending:{},lives:{},workers:{}
  }
  observers.set(s,a)
  if(!archive){
    for(const b of s.brood)register(a,b,s.time)
    for(const adult of s.adults)identify(s,adult)
  }
  return a
}
export function event(s,type,data={}){
  const a=observers.get(s)
  if(a){
    const row={at:s.time,type,...data}
    a.events.push(row)
    if(type==='egg'){
      a.lastEgg=s.time
      const w=a.winters.at(-1)
      if(w?.end && !a.resting)w.firstEgg??=s.time
    }
    if(data.laid!=null)retain(a,row)
  }
}
function snapshot(s,y){
  const rooms={}
  for(const [key,c] of Object.entries(chamberClimate(s,y)))
    rooms[key]={temp:round(c.temp),moisture:round(c.moisture),brood:[0,0,0]}
  for(const b of s.brood)rooms[roomOf(b)].brood[b.stage]+=b.count
  return rooms
}
export function decision(s,ant,move){
  const a=observers.get(s)
  if(!a)return
  const {batch,dest,reason,gain}=move,source=roomOf(batch)
  const rooms=snapshot(s,yearAt(s))
  a.pending[ant.id]={since:batch.candidate?.since??s.time,decision:s.time,source,dest,reason,
    gain:Number.isFinite(gain)?gain:null,stage:batch.stage,origin:rooms[source],target:rooms[dest]}
}
export function deposited(s,ant,batch){
  const a=observers.get(s)
  if(!a)return
  const source=roomOf(batch),dest=ant.task.path[ant.task.goal]
  const rooms=snapshot(s,yearAt(s))
  const id=ant.id
  event(s,source==='queen'?'first':'move',{id,laid:batch.laid,count:batch.count,stage:batch.stage,
    source,dest,...a.pending[id],drop:Math.round(s.routeStart+ant.task.drop*1000),
    beforeDrop:{origin:rooms[source],target:rooms[dest]}})
  delete a.pending[id]
}
export function sample(s,y=yearAt(s),water=s.water){
  const a=observers.get(s)
  if(!a || a.sampled===s.time)return
  seasonChange(s,y)
  a.sampled=a.until=s.time
  const date=new Date(s.time+3600000).toISOString().slice(0,10)
  let d=a.days.at(-1)
  if(d?.date!==date){
    d={date,from:s.time,used:0}
    prune(a)
    a.days.push(d)
    if(a.days.length>1096)a.days.shift()
  }
  d.used+=water-s.water
  if(y.resting)a.winters.at(-1).used+=water-s.water
  if(a.lastEgg>=d.from)d.lastEgg=a.lastEgg
  d.calendar=calendarPhase(s.time)
  d.phase=y.phase
  d.resting=y.resting
  d.initialFat??=round(s.cycle.fat*100)
  if((s.time-a.from)%(5*minute)===0 || !s.health){
    const row={at:s.time,calendar:d.calendar,phase:y.phase,resting:y.resting,water:round(s.water),fat:round(s.cycle.fat*100),
      deliveries:s.trips,rooms:snapshot(s,y)}
    a.samples.push(row)
    while(a.samples[0].at<s.time-7*day)a.samples.shift()
    const cutoff=a.samples[0].at
    while(a.events[0]?.at<cutoff)a.events.shift()
    Object.assign(d,{at:s.time,phase:y.phase,water:row.water,fat:row.fat,rooms:row.rooms})
  }
}

// On hatching the adult is sorted by lifespan before the roster assigns
// an ID. Track the object itself during that minute, never its array index.
const hatchlings=new WeakMap()
export function hatched(s,adult,batch){
  if(observers.has(s))hatchlings.set(adult,batch.laid)
}
export function identify(s,adult){
  const a=observers.get(s)
  if(!a || !adult.ant)return
  const id=adult.ant.id,laid=hatchlings.get(adult)
  const worker=a.workers[id]??={id,known:s.time}
  if(laid!=null && a.lives[laid]){
    worker.laid=laid
    a.lives[laid].ids.push(id)
  }else if(id<=20 && adult.born<=s.routeStart)worker.entered=adult.born
}
export function milestone(s,id,key,at=s.time){
  const a=observers.get(s)
  if(!a)return
  const worker=a.workers[id]
  if(worker && at>=a.from)worker[key]??=at
  if(key==='death')delete a.pending[id]
  const winter=a.winters.at(-1)
  if(key==='outside' && winter?.end && at>=winter.end && (!winter.outside || at<winter.outside)){
    winter.outside=at
    winter.id=id
  }
}
function register(a,b,at){
  if(b.laid==null)return
  a.lives[b.laid]??={laid:b.laid,count:b.count,known:at,initial:b.stage,room:roomOf(b),ids:[],steps:[]}
}
function retain(a,e){
  if(e.type==='egg')register(a,{...e,stage:0},e.at)
  const life=a.lives[e.laid]
  if(!life)return
  if(e.type==='first'||e.type==='move'){
    life.steps.push({at:e.at,type:e.type,id:e.id,room:e.dest})
    const moves=life.steps.filter(x=>x.type==='move')
    if(moves.length>128){
      life.steps.splice(life.steps.indexOf(moves[0]),1)
      life.omitted=(life.omitted||0)+1
    }
  }else if(e.type!=='egg')life.steps.push(e)
}
function prune(a){
  const retired=Object.values(a.workers).filter(w=>w.death).sort((a,b)=>b.death-a.death)
  for(const w of retired.slice(512))delete a.workers[w.id]
  for(const life of Object.values(a.lives)){
    if(life.ids.length && !life.ids.some(id=>a.workers[id]))delete a.lives[life.laid]
  }
}

export function delivery(s,run){
  const a=observers.get(s)
  if(!a)return
  const {id,kind,amount,source='sap',mark=null}=run
  const deliveries=a.deliveries??=[]
  deliveries.push({at:s.time,id,kind,amount,source,mark})
  if(deliveries.length>512)deliveries.shift()
}

export function seasonChange(s,y){
  const a=observers.get(s)
  if(!a || a.resting===y.resting)return
  if(y.resting){
    const row={begin:a.resting===undefined?null:s.time,observed:s.time,initialFat:round(s.cycle.fat*100),used:0}
    a.winters.push(row)
    if(a.winters.length>5)a.winters.shift()
  }else if(a.resting){
    Object.assign(a.winters.at(-1),{end:s.time,endFat:round(s.cycle.fat*100)})
  }
  a.resting=y.resting
}
