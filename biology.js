import {event,hatched,milestone} from './observations.js'
import {yearAt} from './seasons.js'
import {roomOf} from './climate.js'

// Each stage has its own temperature response. Interpolate rates, not durations.
// Table 2, Kipyatkov et al. (2004), Borisovka population. See Konzept/Zeitmodell.md.
const curves = [
  [[17.1,53.7],[20.7,25.3],[22.8,20.7],[24.7,16.7],[26.8,14.7]],
  [[20.6,21.1],[23,13.5],[24.8,10.2],[27,8.7]],
  [[20.2,24.5],[22,20.4],[25.4,14.5],[27.2,12.5]]
]
export function dailyRate(stage,temp) {
  const curve=curves[stage]
  if(temp<=curve[0][0])return 1/curve[0][1]
  for(let i=1;i<curve.length;i++) {
    const [low,a]=curve[i-1], [high,b]=curve[i]
    if(temp<=high)return (1-(temp-low)/(high-low))/a+((temp-low)/(high-low))/b
  }
  return 1/curve.at(-1)[1]
}
const day=86400000
// Seed is part of the save, so catch-up consumes exactly the same random draws.
function draw(s) {
  s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0
  return (s.seed+.5)/4294967296
}
const interval=s=>.35+1.3*draw(s)
function addWorker(s,born) {
  const mean=s.workers<75?434:309
  const lifespan=mean*Math.sqrt(-Math.log(draw(s)))*1.12838
  s.adults.push({born,death:born+Math.max(1,lifespan)*day,count:1})
}

export function initBiology(s) {
  if(s.timing===1)return
  s.timing=1
  s.seed=s.start>>>0
  s.eggBudget=interval(s)
  delete s.nextEgg
  const old=s.adults
  s.adults=[]
  for(const a of old) for(let j=0;j<a.count;j++) addWorker(s,a.born)
  s.adults.sort((a,b)=>a.death-b.death)
  const limits=[0,12,27,43]
  for(const batch of s.brood??[]) {
    batch.stage=batch.age<12?0:batch.age<27?1:2
    batch.progress=(batch.age-limits[batch.stage])/(limits[batch.stage+1]-limits[batch.stage])
    batch.factor=1
    delete batch.age
  }
}

export function develop(s,rooms,stress,record,year=yearAt(s)) {
  const larvalCare=s.supply.larvaeFed
  const hasLarvae=s.brood.some(b=>b.stage===1)
  for(let i=s.brood.length-1;i>=0;i--) {
    const b=s.brood[i]
    if(year.resting || b.stage===1 && !year.growth)continue
    const nutrition=b.stage===1&&!larvalCare?.35:1
    const daily=dailyRate(b.stage,rooms[roomOf(b)].temp)
    b.progress+=daily/1440*b.factor*nutrition*(b.stage===1?year.growth:1)*(stress?.55:1)
    if(b.progress<1)continue
    b.progress-=1
    b.stage++
    event(s,["egg","larva","pupa","hatch"][b.stage],{laid:b.laid??null,count:b.count,room:roomOf(b)})
    if(b.stage===1) record(s,'Eine Larve ist geschlüpft.')
    if(b.stage===2) record(s,'Eine Larve hat sich verpuppt.')
    if(b.stage===3) {
      for(let k=0;k<b.count;k++){
        addWorker(s,s.time)
        hatched(s,s.adults.at(-1),b)
      }
      s.adults.sort((a,b)=>a.death-b.death)
      s.workers+=b.count
      s.brood.splice(i,1)
      record(s,b.count===1?'Eine Arbeiterin ist geschlüpft.':b.count+' Arbeiterinnen sind geschlüpft.')
    }
  }
  while(s.adults.length && s.adults[0].death<=s.time) {
    const dead=s.adults.shift()
    milestone(s,dead.ant?.id,'death')
    s.workers-=dead.count
    // A worker's crop is part of the shared pool, even during diapause.
    s.supply.crop=Math.max(0,s.supply.crop-(dead.ant?.crop||0))
    record(s,'Eine Arbeiterin ist gestorben.')
  }
  if(!year.laying || stress || !s.workers || s.health<60 || !s.supply.queenProtein || s.reserve<15)return
  // Majidifar et al., Fig. 4a. Population averages over days, not exact schedules.
  const perDay=(hasLarvae?3.3:1.5)*Math.min(1,s.reserve/50)
  s.eggBudget-=perDay*year.laying/1440
  if(s.eggBudget<=0) {
    s.brood.push({stage:0,progress:0,count:1,factor:.94+.12*draw(s),laid:s.time})
    event(s,'egg',{laid:s.time,count:1,room:'queen'})
    s.eggBudget+=interval(s)
    record(s,'Die Königin hat ein Ei gelegt.')
  }
}
