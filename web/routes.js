// Coordinates are shared by the rendered parts, locomotion and the server clock.
export const crossing = [[-4,0,7],[7,4,7],[19,4,7],[30,0,7]]
export const queen = [-36,-11,12.25]
export const exit = [[-38.2,-11,12.25],[-41.7,-10.8,12.25],[-44,-8,12.25],
  [-43.2,-5.7,12.25],[-40,-4.7,12.25],[-38,-2.8,12.25],[-38.6,0,12.25]]
export const nursery = [[-33.8,-11,12.25],[-29,-10.7,12.25],[-24,-8,12.25],
  [-20,-8.6,12.25],[-16,-9.6,12.25],[-12,-9,12.25]]
export const food = [37,0,7], water = [45,0,5]
const trunk = [...exit,[-35,0,10],[-29,0,9],[-22,0,10],[-15,0,8],[-9,0,7],...crossing]
export const paths = {
  food:[...trunk.slice(1),[34.8,0,7],[35.16,.29,7],[35.8,.29,7]],
  water:[...trunk,[34,0,3],[39,0,2],[42.83,0,4.7],[43.23,.29,4.9],[43.5,.29,5]],
  nurse:[exit[0],[-38.3,-11,11.3],[-35,-11,11.3],...nursery],
  scout:[...exit,[-36,0,10],[-32,0,9],[-26,0,8],[-21,0,10],[-14,0,7]]
}
export const role = i => ['food','nurse','water','food','scout','nurse','food','water','nurse','food'][i%10]
export const mmPerUnit = 3
const tracks = {}
for (const [key,path] of Object.entries(paths)) {
  const segments=[]
  let length=0
  for (let i=1;i<path.length;i++) {
    const start=path[i-1]
    const vector=path[i].map((x,k)=>x-start[k])
    const size=Math.hypot(...vector)
    segments.push({start,vector,size,from:length})
    length+=size
  }
  tracks[key]={segments,length}
}
export const elapsed = (state, at) => Math.max(0,(at-state.routeStart)/1000)
// Walking and stops in real seconds. See Konzept/Zeitmodell.md for calibration.
const clocks=[]
const fraction=n=>n-Math.floor(n)
export function schedule(i) {
  if(clocks[i])return clocks[i]
  const job=role(i)
  const {length}=tracks[job]
  const jitter=fraction(i*.7320508+.31)
  const collecting=job==='food'||job==='water'
  const speed=(collecting?15.6+4.8*jitter:4+6*jitter)/mmPerUnit
  const outbound=length/speed
  const feedTime=job==='food'?58+34*fraction(i*.413+.2):
    job==='water'?23+jitter*30:7+jitter*29
  const leave=outbound+feedTime
  const arrival=leave+outbound
  // Feed nestmates, retreat to an individual resting place, then start again.
  const pause=collecting?330+810*fraction(i*.531+.08):14+59*jitter
  const cycle=arrival+pause
  const origin=fraction(i*.61803398875+.003)*cycle
  return clocks[i]={job,speed,outbound,leave,arrival,cycle,origin}
}

function along(track,d) {
  const seg=track.segments.find(seg=>d<=seg.from+seg.size)||track.segments.at(-1)
  const w=Math.min(1,Math.max(0,(d-seg.from)/seg.size))
  return {p:seg.start.map((x,k)=>x+seg.vector[k]*w),vector:seg.vector}
}

export function motion(i, seconds, runs) {
  const {job,cycle,speed,origin,outbound,leave,arrival}=schedule(i)
  const time=(seconds+origin)%cycle
  const run=job==='food' && runs?.find(r=>r.i===i && Math.abs(r.start-(seconds-time))<.01)
  if(job==='food' && runs && !run && time<arrival) {
    const retreat=Math.min(time,arrival-time)
    const pos=1.6+fraction(i*.382+.13)*8.5
    const rest=along(tracks.food,Math.min(retreat*1.6,pos))
    rest.p[2]+=.26+.04*(i%3)
    const walking=retreat*1.6<pos
    return {p:rest.p,vector:rest.vector.map(c=>c*(time<arrival/2?1:-1)),job,walking,resting:true,
      speed:walking?1.6*mmPerUnit:0,turn:0,returning:false,untilDeparture:cycle-time}
  }
  const returning=time>=leave
  const waiting=time>=arrival
  const feeding=time>=outbound&&!returning
  const d=returning?speed*(arrival-time):speed*time
  const {p,vector}=along(tracks[job],d)
  const turn=Math.min(1,Math.max(0,1+(time-(returning?cycle:leave))/1.1))
  const lane=.26+.04*(i%3)
  p[2]+=(returning?-1:1)*lane*Math.cos(turn*Math.PI)
  let walking=!waiting&&!feeding
  let resting=false
  if(waiting && cycle-arrival>100 && time>arrival+12 && cycle-time>1.1) {
    // Stay in a gallery during the long break. Avoid stacking ants at the queen.
    const dt=time-arrival-12, remaining=cycle-time-1.1
    const pos=2+fraction(i*.382+.13)*10.1
    const rest=along(tracks[job],Math.min(dt*1.6,remaining*1.6,pos))
    rest.p[2]-=lane
    const direction=dt<remaining?1:-1
    resting=true
    walking=Math.min(dt,remaining)*1.6<pos
    return {p:rest.p,vector:rest.vector.map(c=>c*direction),job,walking,resting,
      speed:walking?1.6*mmPerUnit:0,turn:0,returning:false,untilDeparture:cycle-time}
  }
  const load=returning && walking ? (runs ? run?.kind : 'sugar') : undefined
  return {p,job,returning,load,turn,walking,vector,resting,
    untilDeparture:cycle-time,speed:walking?speed*mmPerUnit:0}
}
