import {yearAt,dailyWave} from './seasons.js'
import {galleries,complete} from './web/modules.js'

const minute=60000,day=1440*minute


// Simulation parameters, not measured Lasius niger climate optima. The deeper
// rooms have a smaller daily swing and lag the surface. The moistening point
// is on the queen's side, away from the dry end of the nest.
const profiles={
  queen:       {mean:22,   swing:.85, lag:2,   wet:3,  delay:12},
  eggRoom:     {mean:21.9, swing:.55, lag:3,   wet:5,  delay:25},
  larvae:      {mean:22.6, swing:1.2, lag:1.5, wet:0,  delay:55},
  pupae:       {mean:23.1, swing:1.5, lag:1,   wet:-9, delay:110},
  lowerNursery:{mean:22.2, swing:.45, lag:3.5, wet:4,  delay:75},
  lowerVault:  {mean:22.5, swing:.5,  lag:3,   wet:-5, delay:140},
  upper:       {mean:22.4, swing:1.6, lag:.5,  wet:-3, delay:40},
  end:         {mean:23,   swing:1.7, lag:.25, wet:-11,delay:125}
}
const beds=['eggRoom','larvae','pupae',...galleries.map(g=>g.chamber)]
const preferred=[
  {temp:22,moisture:73},
  {temp:23,moisture:68},
  {temp:23.5,moisture:59}
]
export const mistDose=8
export function mistNest(s){
  s.moisture+=mistDose
  // Save the application time, not one independent clock per chamber.
  s.mistTimes=(s.mistTimes||[]).filter(at=>s.time-at<day)
  s.mistTimes.push(s.time)
}

export function chamberClimate(s,year=yearAt(s)){
  const rooms={}
  for(const [id,p] of Object.entries(profiles)){
    const g=galleries.find(g=>g.chamber===id)
    if(g && !complete(s,g))continue
    const mean=year.mean+(p.mean-22)*year.swing/1.8
    const temp=mean+p.swing*year.swing/1.8*dailyWave(s.time-p.lag*60*minute)
    let wet=s.moisture+p.wet-(temp-mean)*.8
    for(const at of s.mistTimes||[]){
      const age=(s.time-at)/minute
      if(age<1440)wet-=mistDose*Math.exp(-age/p.delay)
    }
    rooms[id]={temp,moisture:Math.min(100,Math.max(0,wet)),nursery:beds.includes(id)}
  }
  return rooms
}
export const roomOf=batch=>!batch.place || batch.place==='eggs' || batch.place==='pass'?'queen':batch.place

// Squared distance from stage preferences. Two degrees and six moisture
// points have the same weight. Extra space matters once a bed fills up.
function cost(room,stage){
  const ideal=preferred[stage]
  return ((room.temp-ideal.temp)/2)**2+((room.moisture-ideal.moisture)/6)**2
}
const crowding=n=>Math.max(0,n-24)*.16
export function chooseMove(s,rooms,ants){
  const open=beds.filter(id=>rooms[id])
  const occupied=Object.fromEntries(open.map(id=>[id,0]))
  const busy=new Set()
  for(const a of ants)if(a.task?.egg!=null)busy.add(a.task.egg)
  for(const b of s.brood)if(b.place in occupied)occupied[b.place]+=b.count
  const costs=[]
  let next
  for(const batch of s.brood){
    if(batch.laid==null)continue
    const source=roomOf(batch),stage=batch.stage
    const scores=costs[stage]??=Object.fromEntries(open.map(id=>[id,cost(rooms[id],stage)]))
    const fresh=source==='queen'
    const here=fresh?Infinity:scores[source]+crowding(occupied[source])
    let best=here,dest=source
    for(const id of open){
      if(id===source)continue
      const value=scores[id]+crowding(occupied[id]+batch.count)
      if(value<best){best=value;dest=id}
    }
    // A sustained advantage avoids carrying brood back and forth at dusk.
    // Newly laid eggs and the legacy queen-side site need a first pickup.
    if(here-best<.5){
      delete batch.candidate
      continue
    }
    if(!fresh){
      const c=batch.candidate
      if(c?.room!==dest || c.stage!==stage)batch.candidate={room:dest,stage,since:s.time}
      if(s.time-batch.candidate.since<15*minute)continue
    }
    if(busy.has(batch.laid) || (next && next.gain>=here-best))continue
    const target=rooms[dest],origin=rooms[source]
    const ideal=preferred[stage]
    const moistureGain=((origin.moisture-ideal.moisture)**2-(target.moisture-ideal.moisture)**2)/36
    const tempGain=((origin.temp-ideal.temp)**2-(target.temp-ideal.temp)**2)/4
    const reason=fresh?'Erstablage':here-best-tempGain-moistureGain>Math.max(tempGain,moistureGain)?'mehr Platz':
      moistureGain>tempGain?(target.moisture>origin.moisture?'feuchter':'trockener'):
      target.temp>origin.temp?'wärmer':'kühler'
    next={batch,dest,gain:here-best,reason}
  }
  return next
}
