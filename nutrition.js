import {delivery} from './observations.js'
// Abstract portions throughout. The outside dish, loads in transit, social
// crops, perishable protein and queen's own reserve are separate accounts.
import { elapsed } from './web/routes.js'

export const dish = 125
export const queenCapacity = 4
const workerCapacity = 1.25
const clamp = (x,limit) => Math.min(Math.max(0,x),limit)
export const cropCapacity = s => workerCapacity*s.workers

export function larvae(s) {
  return (s.brood??[]).reduce((n,b)=>n+(b.stage===1 ? b.count : 0),0)
}

export const dailySugar = (workers,n) => .72*workers+.10*n
export const dailyProtein = (n,year) => .48*(year?.laying??1)+.12*n*(year?.growth??1)
export const queenDailyPercent = 28

export function initFood(s) {
  if(s.supply)return
  const now=elapsed(s,s.time)
  s.supply={crop:0,protein:0,runs:[],planned:now,initialTrips:s.trips,meals:0,lastMeal:null,
    deficit:0,larvaeFed:false,queenProtein:false,collecting:true}
  delete s.foodSince
}

// The probability depends on available volume, strength is fixed per mark.
// A roll is scheduled at departure, so a restart never repeats the draw.
export function markStrength(available,roll,workers){
  const chance=.15+.70*Math.min(1,available/6.5)
  return roll<chance?.12+Math.min(.36,workers*.004):0
}

function transport(s,now,record) {
  const f=s.supply
  f.runs=f.runs.filter(run=>run.id?s.adults.some(x=>x.ant?.id===run.id):run.i<s.workers)
  for(const run of f.runs) {
    if(!run.picked && run.pickup<=now) {
      const drop=run.source==='cliff',available=drop?s.drop:s.food*dish/100
      run.amount=Math.min(run.amount,available)
      if(drop)s.drop=available-run.amount<1e-9?0:available-run.amount
      else{
        s.food=Math.max(0,s.food-run.amount*100/dish)
        if(s.food<1e-9)s.food=0
      }
      run.picked=true
      const worker=s.adults.find(x=>x.ant?.id===run.id)?.ant
      if(worker?.task && worker.task.start===run.start) {
        const task=worker.task
        if(!run.amount)delete task.cargo
        else {
          const yieldRatio=run.amount/(run.kind==='sugar'?.65:.32)
          worker[drop?'dropMemory':'memory']=task.path.slice(0,task.goal+1)
          if(task.signalRoll!=null)task.mark=markStrength(available,task.signalRoll,s.workers)
          else if(yieldRatio>.45)task.mark=yieldRatio*(.12+Math.min(.36,s.workers*.004))
          run.mark=task.mark||0
        }
      }
    }
    if(run.arrival<=now && run.amount>0) {
      if(run.kind==='sugar') {
        f.crop+=run.amount
        const carrier=s.adults.find(x=>x.ant?.id===run.id)?.ant
        if(carrier)carrier.crop=Math.min(1.25,carrier.crop+run.amount)
      }
      else f.protein+=run.amount
      delivery(s,run)
      s.trips++
      s.lastDelivery=s.time
      if(s.trips===1)record(s,'Die erste Sammlerin hat Nahrung ins Nest gebracht.')
    }
  }
  f.runs=f.runs.filter(run=>run.arrival>now && run.amount>0)
  f.crop=Math.min(f.crop,cropCapacity(s))
}

// A delivery is not a meal. A nurse transfers a small portion only when the
// queen is hungry, a nurse reaches her and the shared crop pool contains food.
export function distribute(s,record,year) {
  const f=s.supply
  const now=elapsed(s,s.time)
  transport(s,now,record)
  const n=larvae(s)
  // Body reserves are distinct from the social crop. A full reserve
  // represents six active days of metabolic demand at the current colony size.
  const baseline=dailySugar(s.workers,n)
  const capacity=6*(baseline+queenCapacity*queenDailyPercent/100)
  let metabolism=year.metabolic
  if(year.resting || year.phase==='spring'){
    const fromFat=Math.min(s.cycle.fat,metabolism/(6*1440))
    s.cycle.fat-=fromFat
    metabolism=Math.max(0,metabolism-fromFat*6*1440)
    if(metabolism<1e-10)metabolism=0
  }else if(year.storing && s.workers && f.crop>cropCapacity(s)*.45){
    const stored=Math.min((1-s.cycle.fat)*capacity,.3*capacity/(6*1440),f.crop)
    f.crop-=stored
    s.cycle.fat=Math.min(1,s.cycle.fat+stored/capacity)
  }
  const demand=baseline*metabolism/1440
  const covered=f.crop>=demand && s.workers>0
  f.crop=Math.max(0,f.crop-demand)
  f.deficit=covered?Math.max(0,f.deficit-3):f.deficit+1
  const proteinNeed=dailyProtein(n,year)/1440
  f.protein*=Math.exp(-1/1440)
  f.queenProtein=proteinNeed>0 && f.protein>=proteinNeed && s.workers>0
  f.larvaeFed=!!year.growth && f.queenProtein && covered
  f.protein=Math.max(0,f.protein-proteinNeed)
  s.reserve=Math.max(0,s.reserve-queenDailyPercent*metabolism/1440)
  if(!year.resting && s.reserve<=65 && f.crop>0 && (f.lastMeal==null || s.time-f.lastMeal>=3600000)) {
    const feed=()=>{
      if(f.lastMeal===s.time)return
      const portion=clamp(f.crop,queenCapacity*.08)
      if(portion<queenCapacity*.01)return
      f.crop-=portion
      s.reserve+=100*portion/queenCapacity
      f.meals++
      f.lastMeal=s.time
      record(s,'Die Königin hat von einer Arbeiterin Nahrung aus dem gemeinsamen Vorrat erhalten.')
    }
    if(s.workers===1 || s.adults.some(({ant})=>ant?.task?.job==='queen' &&
      ant.task.reach<=now && ant.task.reach>now-60))feed()
  }
}

export function foodStatus(s) {
  const f=s.supply, cap=cropCapacity(s)
  return {deliveries:s.trips-f.initialTrips, cropPercent:cap?100*Math.min(1,f.crop/cap):0, meals:f.meals,lastMeal:f.lastMeal,
    proteinAvailable:f.queenProtein,larvaeFed:f.larvaeFed,shortage:f.deficit>=360,
    runs:f.runs}
}
