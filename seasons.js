// Central European terrarium at 51° N, using standard time all year. The Pi
// and Mac must agree across DST changes, leap days and offline catch-up.
const day=86400000,hour=day/24
const mix=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)}
export const phases={
  summer:'Sommer',autumn:'Herbst',winter:'Winterruhe',spring:'Frühling',
  prepare:'Wintervorbereitung',cooling:'Abkühlung',build:'Kolonieaufbau'
}
let cached
function calendar(time){
  const local=time+hour,index=Math.floor(local/day)
  if(cached?.index===index)return cached
  const year=new Date(local).getUTCFullYear()
  const at=(m,d=1)=>Date.UTC(year,m-1,d)/day
  const angle=2*Math.PI*(index-at(3,20))/365.2425
  const declination=23.44*Math.PI/180*Math.sin(angle)
  const daylight=24/Math.PI*Math.acos(-Math.tan(51*Math.PI/180)*Math.tan(declination))
  const phase=index<at(4)||index>=at(11)?'winter':index<at(6)?'spring':index<at(9)?'summer':'autumn'
  return cached={index,phase,daylight,spring:at(4),summer:at(6),taper:at(8,10),autumn:at(9),winter:at(11)}
}

export const calendarPhase=time=>calendar(time).phase

export function yearAt(s){
  const c=calendar(s.time),date=(s.time+hour)/day
  let phase=c.phase
  let warmth=phase==='winter'?0:phase==='spring'?mix((date-c.spring)/(c.summer-c.spring)):
    phase==='autumn'?1-mix((date-c.autumn-17)/(c.winter-c.autumn-17)):1
  // Active pre-season saves can contain fresh eggs in midwinter. Give the
  // last eggs/pupae time to finish, then blend into the annual curve.
  if(s.time<s.cycle?.buildUntil){
    phase='build'
    warmth=1
  }else if(s.cycle?.adoptedAt!=null){
    const cooling=s.cycle.coolingAt
    if(cooling==null){phase='prepare';warmth=1}
    else if(s.time<cooling+21*day){
      phase='cooling'
      warmth=1-(1-warmth)*mix((s.time-cooling)/(21*day))
    }
  }
  const mean=6+16*warmth,swing=.35+1.45*warmth
  const activity=mix((mean-10.5)/9)
  const resting=activity===0
  const growth=phase==='summer'||phase==='build'?1:phase==='spring'?mix((mean-15)/5):0
  const laying=phase==='build'?1:growth*(1-mix((date-c.taper)/(c.autumn-c.taper)))
  const storing=!resting && (phase==='prepare'||phase==='cooling'||phase==='autumn'||phase==='summer' && date>=c.taper)
  const water=.055+.945*activity
  const metabolic=resting?.022:.12+.88*activity
  return {phase,mean,swing,activity,resting,growth,laying,storing,water,metabolic,daylight:c.daylight}
}

export function initYear(s,newColony=false){
  if(s.cycle)return
  const current=yearAt(s)
  // New winter colonies arrive with autumn body reserves. An existing colony
  // must build those reserves from real deliveries, without a free refill.
  s.cycle={phase:current.phase,fat:newColony && current.activity<1?.95:0}
  if(!newColony && s.health && (current.phase==='winter'||current.phase==='autumn' && current.mean<21)){
    s.cycle.adoptedAt=s.time
    s.cycle.phase='prepare'
    s.journal.unshift({at:s.time,message:'Wintervorbereitung beginnt. Die Eiablage pausiert, das Nest bleibt zunächst warm.'})
    s.journal.length=Math.min(120,s.journal.length)
  }
}
// Explicit opt-in for a still warm colony. Keep the existing egg interval,
// food and winter reserves. Rejoin the calendar at full summer warmth.
export function postponeWinter(s){
  const c=s.cycle
  if(!s.health || c?.phase!=='prepare' || c.adoptedAt==null || c.coolingAt!=null || calendar(s.time).phase!=='winter')
    throw Error('Nur während der warmen Wintervorbereitung möglich.')
  const local=new Date(s.time+hour)
  const year=local.getUTCFullYear()+(local.getUTCMonth()>=10?1:0)
  delete c.adoptedAt
  c.buildUntil=Date.UTC(year,5,1)-hour
  c.phase='build'
  s.journal.unshift({at:s.time,message:'Kolonieaufbau. Die Winterruhe entfällt einmalig. Die Königin kann wieder Eier legen.'})
  s.journal.length=Math.min(120,s.journal.length)
}

export function stepYear(s,record){
  const cycle=s.cycle
  if(s.time>=cycle.buildUntil)delete cycle.buildUntil
  if(cycle.adoptedAt!=null){
    if(cycle.coolingAt==null && s.time-cycle.adoptedAt>=21*day && !s.brood.some(b=>b.stage!==1))
      cycle.coolingAt=s.time
    if(cycle.coolingAt!=null && s.time-cycle.coolingAt>=21*day){
      delete cycle.adoptedAt
      delete cycle.coolingAt
    }
  }
  const y=yearAt(s)
  if(cycle.phase!==y.phase){
    cycle.phase=y.phase
    const event={
      cooling:'Das Nest kühlt über drei Wochen schrittweise ab.',
      winter:'Winterruhe. Die Larven ruhen. Wasser und Nestfeuchte weiter prüfen.',
      spring:'Frühling. Das Nest erwärmt sich allmählich.',
      summer:'Sommer. Die Kolonie ist in der aktiven Jahreszeit.',
      autumn:'Herbst. Die Eiablage endet, die Larven gehen in Diapause.'
    }
    record(s,event[y.phase])
  }
  return y
}

export function dailyWave(time){
  return Math.cos((time/day-14/24)*Math.PI*2)
}
export function temperature(time,year=yearAt({time})){
  return year.mean+year.swing*dailyWave(time)
}

export function seasonStatus(s,y){
  const solarHour=((s.time+hour)/hour)%24
  const sun=mix((y.daylight/2-Math.abs(12-solarHour)+.5)/1.5)
  return {...y,label:phases[y.phase],sun,reserves:100*(s.cycle?.fat||0),coolingAt:s.cycle?.coolingAt,buildUntil:s.cycle?.buildUntil}
}
