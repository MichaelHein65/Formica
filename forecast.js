import {yearAt} from './seasons.js'
import { cropCapacity, dailyProtein, dailySugar, dish, larvae, queenCapacity, queenDailyPercent } from './nutrition.js'

export const waterRate = workers => 2 + .8*Math.sqrt(workers)
export const dryingRate = heat => Math.max(.22,2.6 + (heat-22)*.3)

// Keep all food in the same units as the dish. A pickup, delivery or transfer
// to the queen only moves food between accounts and must not inflate demand.
export function nestStock(s) {
  const transit=s.supply.runs.reduce((n,r)=>n+(r.picked?r.amount:0),0)
  return (s.supply.crop+s.supply.protein+transit+queenCapacity*s.reserve/100)*100/dish
}

// Called once per simulated minute, outside of care actions (including catch-up).
export function measure(s, moisture, water, food, stock,drop=0) {
  const history=s.usage??=[]
  if (!history.length || history.at(-1).minutes===60) {
    history.push({minutes:0,moisture:0,water:0,food:0})
    if(history.length>24)history.shift()
  }
  const bucket=history.at(-1)
  bucket.minutes++
  bucket.moisture+=moisture-s.moisture
  bucket.water+=water-s.water
  bucket.food+=Math.max(0,food-s.food+(drop-(s.drop||0))*100/dish+stock-nestStock(s))
}

// Times are in hours. The bands are planning margins, not confidence intervals.
function estimate(value, threshold, limit, model, observed, weight, margin, buffer=0) {
  if (!model) return {rate:null,due:null,critical:null}
  const rate=model*(1-weight)+observed*weight
  const spread=Math.max(margin*rate,Math.abs(rate-model))
  const range=target=>{
    if(value<=target)return [0,0]
    const remaining=Math.max(0,value-target+buffer)
    return [24*remaining/(rate+spread),24*remaining/Math.max(rate-spread,model*.5)]
  }
  return {rate,due:range(threshold),critical:range(limit)}
}

export function forecast(s) {
  const y=yearAt(s)
  const history=s.usage||[]
  const minutes=history.reduce((n,b)=>n+b.minutes,0)
  const observed=key=>minutes?history.reduce((n,b)=>n+b[key],0)*1440/minutes:0
  const weight=Math.min(.65,minutes/1440)
  const n=larvae(s), f=s.supply
  const sugar=(dailySugar(s.workers,n)+queenDailyPercent*queenCapacity/100)*(y.metabolic+(y.storing && s.cycle?.fat<1?.3:0))
  const foodRate=(sugar+dailyProtein(n,y)+f.protein)*100/dish
  // Collectors refill social stomachs in bursts between 68% and 82% capacity.
  const inTransit=f.runs.reduce((total,r)=>total+(r.picked && r.kind==='sugar'?r.amount:0),0)
  const buffer=(f.crop+inTransit-.75*cropCapacity(s))*100/dish
  const food=estimate(s.food,25,0,s.workers && !y.resting?foodRate:0,observed('food'),weight,.18,buffer)
  const water=estimate(s.water,25,0,waterRate(s.workers)*y.water,observed('water'),weight,.07)
  const moisture=estimate(s.moisture,52,38,dryingRate(y.mean),observed('moisture'),weight,.10)
  const sugarHours=24*f.crop/sugar
  const alerts=[]
  const add=(level,spot,title,text)=>alerts.push({level,spot,title,text})
  if(s.water<=0) add(3,'water','Tränke leer','Fülle sofort Wasser in der Wiesenarena nach. Die Kolonie verliert Gesundheit.')
  else if(s.water<=25) add(2,'water','Wasser wird knapp','Fülle die Tränke in der Wiesenarena auf.')
  else if(water.due[0]<=24) add(1,'water','Wasser prüfen','Die Tränke könnte binnen 24 Stunden auf 25 % sinken. Plane das Auffüllen ein.')
  if(s.moisture<38) add(3,'mist','Nest zu trocken','Befeuchte die Nestzone links unten sofort. Die Trockenheit schädigt die Kolonie.')
  else if(s.moisture<=52) add(2,'mist','Nest trocknet aus','Befeuchte die Nestzone links unten und prüfe den Wert danach erneut.')
  else if(moisture.due[0]<=24) add(1,'mist','Nestfeuchte prüfen','Die Nestzone könnte binnen 24 Stunden auf 52 % sinken. Prüfe sie heute erneut.')
  if(!s.workers) {
    add(3,'nest','Keine Arbeiterinnen','Die Königin erhält keine Lieferungen mehr. Prüfe die Brutkammer und das Tagebuch.')
  } else if(y.resting) {
    if(f.deficit>=360 || !s.reserve)add(3,'nest','Reserven erschöpft','Die Kolonie hat kaum noch Energie. Die Arbeiterinnen bleiben in der Kälte im Nest.')
    else if(s.cycle?.fat<.1)add(1,'nest','Winterreserve niedrig','Beobachte die Kolonie und prüfe den Vorrat beim Erwachen.')
  } else {
    if(y.storing && s.cycle?.fat<.8 && s.food>25 && s.food<40 && food.due[0]>24)add(1,'feed','Wintervorrat aufbauen','Biete rechtzeitig Nahrung an. Die Arbeiterinnen legen vor der Abkühlung Körperreserven an.')
    if(!s.food && s.drop) add(2,'feed','Schale leer','Der Tropfen liefert nur Zucker. Fülle die Schale für die Eiweißversorgung nach.')
    else if(!s.food) {
      if(!f.crop || f.deficit>=360) add(3,'feed','Zucker fehlt','Schale und Zuckervorrat reichen nicht mehr. Lege sofort Futter in die Wiesenarena.')
      else add(2,'feed','Schale leer','Die Arbeiterinnen nutzen ihren Zuckervorrat. Fülle die Futterschale nach.')
    } else if(s.food<=25) add(2,'feed','Futter wird knapp','Fülle die Schale in der Wiesenarena mit frischer Nahrung auf.')
    else if(food.due[0]<=24) add(1,'feed','Futterschale prüfen','Die Schale könnte binnen 24 Stunden auf 25 % sinken. Prüfe den Füllstand heute erneut.')
    if(f.deficit>=360 && s.food) add(f.deficit>=720?3:2,'feed','Zuckermangel im Nest','Futter ist vorhanden. Prüfe den Weg zur Schale und die Lieferungen ins Nest.')
    if(n && y.growth && !f.queenProtein) add(2,'nursery','Der Brut fehlt Eiweiß',s.food?
      'Die Larven entwickeln sich langsamer. Prüfe die Eiweißlieferungen von der Futterstelle.':
      'Die Larven entwickeln sich langsamer. Fülle die Futterschale für die Sammlerinnen nach.')
    if(s.reserve<15) add(s.reserve===0?3:2,'nest','Königin hungrig',s.food || f.crop?
      'Prüfe die letzte Fütterung. Die Arbeiterinnen versorgen die Königin aus ihrem Vorrat.':
      'Den Arbeiterinnen fehlt Zucker für die Königin. Fülle die Futterschale auf.')
  }
  alerts.sort((a,b)=>b.level-a.level)
  return {minutes,moisture,water,food,sugarHours,alerts}
}
