export const hour=3600000,day=24*hour
export const total=rows=>rows.reduce((n,r)=>n+r.count,0)
const stock=row=>Object.values(row.rooms).reduce((n,r)=>n+r.brood.reduce((a,b)=>a+b,0),0)
// Boundaries are the committed state at t. Count bookings in (start, end].
// A first placement never counts as a relocation, even for an egg already present.
export function windowStats(a,start,end){
  const base=a.samples.findLast(r=>r.at<=start)
  if(!base || end>a.until || end-a.samples.at(-1).at>300000 || a.samples.some((r,i,rows)=>i && r.at>start && rows[i-1].at<end && r.at-rows[i-1].at>300000))
    return {start,end,incomplete:true}
  const before=a.events.filter(e=>e.at>base.at && e.at<=start)
  const n=stock(base)+total(before.filter(e=>e.type==='egg'))-total(before.filter(e=>e.type==='hatch'))
  const events=a.events.filter(e=>e.at>start && e.at<=end)
  const moves=events.filter(e=>e.type==='move' && e.laid!=null && e.laid<=start)
  const changed=[...new Map(moves.map(m=>[m.laid,m])).values()]
  return {start,end,n,moved:total(changed),moves:moves.length,repeat:moves.length-changed.length,
    first:events.filter(e=>e.type==='first').length,other:events.filter(e=>e.type==='mist' && e.at<end).length}
}
export function experiment(a,at){
  const pair=t=>[windowStats(a,t-6*hour,t),windowStats(a,t,t+6*hour)]
  const result={at,windows:pair(at)}
  for(let i=1;i<=7;i++){
    const t=at-i*day,midnight=Math.floor((t+hour)/day)*day-hour
    if(a.samples[0].at>Math.min(midnight,t-6*hour))break
    if(a.events.some(e=>e.type==='mist' && (e.at>=midnight && e.at<midnight+day || Math.abs(e.at-t)<=6*hour)))continue
    const windows=pair(t)
    if(!windows.some(w=>w.incomplete)){result.control={at:t,windows};break}
  }
  return result
}
export function exportData(a){
  const floor=a.samples[0].at
  const gaps=floor>a.start?[{from:a.start,to:floor,reason:'Keine vollständige Detailreihe'}]:[]
  for(let i=1;i<a.samples.length;i++){
    const from=a.samples[i-1].at,to=a.samples[i].at
    if(to-from>300000)gaps.push({from,to,reason:'Messpunkte fehlen'})
  }
  return {...a,fromISO:new Date(a.from).toISOString(),untilISO:new Date(a.until).toISOString(),
    gaps,
    months:months(a),comparisons:a.events.filter(e=>e.type==='mist').map(e=>experiment(a,e.at))}
}

export function months(a){
  const result=[]
  for(const d of a.days){
    const date=d.date.slice(0,7)
    let m=result.at(-1)
    if(m?.date!==date){
      m={date,days:0,calendar:d.calendar,phases:[],used:0,initialFat:d.initialFat}
      result.push(m)
    }
    m.days++
    m.used+=d.used
    if(!m.phases.includes(d.phase))m.phases.push(d.phase)
    if(d.lastEgg)m.lastEgg=d.lastEgg
    if(d.rooms){
      m.fat=d.fat
      m.at=d.at
      m.occupied=Object.keys(d.rooms).filter(k=>d.rooms[k].brood.some(Boolean))
    }
  }
  return result
}
