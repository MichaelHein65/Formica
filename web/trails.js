import {bridges,heathSites,galleries} from './modules.js'
import { exit, nursery, elapsed, mmPerUnit, motion } from './routes.js'
import { relief } from './relief.js'

// Coordinates on the exposed nest floor, both arenas, the two ramps and tube.
// Ground and climbing edges get their elevation profiles from the rendered meshes.
export const sites={}, links={}, edges={}
export const names={
  heath:'Heidearena',eastPort:'Ostrampe',heathPort:'Heiderampe',lichen:'Flechten',sand:'Sandbank',heather:'Heidekraut',
  heathRim:'Heiderand',heathGlass:'Heidescheibe',heathCorner:'Heideecke',lowerNursery:'Untere Brutkammer',lowerVault:'Untere Puppenkammer',
  mouth:'Nesteingang',queen:'Königin',eggs:'Königinnenkammer',eggRoom:'Eikammer',larvae:'Larvenkammer',pupae:'Puppenkammer',
  lookout:'Astende',branch:'Wiesenast',bin:'Abfallplatz',sap:'Futterschale',drink:'Tränke',rock:'Stein',moss:'Moos',twig:'Totholz',
  wood:'Astgabel',tip:'Astspitze',fern:'Farn',grass:'Gräser',bloom:'Blumen',ridge:'Moosrücken',
  pane:'Glasscheibe',glass:'Glasscheibe',cove:'Felsspalte',upper:'Obere Kammer',end:'Randkammer',ledge:'Vorsprung',
  ramp:'Rampe',bridge:'Verbindungsröhre',meadow:'Wiesenarena',grove:'Waldterrarium',oak:'Wurzel'
}
function site(key,p) {
  sites[key]=p
  links[key]=[]
}
for(const [i,p] of exit.entries())site(['queen','hub','bend','turn','fork','up','mouth'][i],p)
for(const [i,p] of nursery.entries())site(['eggs','split','larvae','warm','dry','pupae'][i],p)
for(const {nodes,points} of Object.values(bridges))nodes.forEach((key,i)=>site(key,points[i]))
for(const [key,p] of Object.entries(heathSites))site(key,p)
for(const g of galleries)g.points.forEach(([x,y],i)=>site(g.nodes[i+1],[x,y,12.25]))
for(const [key,p] of Object.entries({
  back:[-38.3,-11,11.23],pass:[-35,-11,11.23],upper:[-31,-4.8,12.25],down:[-29,-7,12.25],
  eggBend:[-28.6,-12.1,12.25],eggRoom:[-26.5,-12.65,12.25],
  side:[-21,-8.4,12.25],rise:[-19,-4.3,12.25],vault:[-15,-3.3,12.25],
  end:[-9,-5,12.25],ledge:[-6,-4.1,12.25],hatch:[-3,0,12.25],
  pairA:[-40.9,-10.85,12.15],pairB:[-39.7,-10.94,12.15],
  pairC:[-32.15,-10.92,12.2],pairD:[-30.95,-10.84,12.2],
  bin:[-48,0,11],grove:[-34,0,9],lane:[-28,0,10],bend2:[-22,0,9],cross:[-15,0,8],
  approach:[-9,0,7],bank:[-27,0,12.9],rim:[-17,0,13],rim2:[-7,0,12.9],
  front:[-44,0,12.9],pane:[-50.85,0,12.85],rock:[-49.6,0,6],moss:[-44,0,1],
  bush:[-37,0,5.8],oak:[-32,0,6],stone:[-24,0,4],base:[-16,0,3],
  lookout:[-41,5,-2],twig:[-25,0,0],wood:[-37,0,-4],tip:[-26,0,-8],
  fern:[-26,0,-5],ridge:[-13,0,-7],grove2:[-38,0,-8],wall:[-50.7,0,-12.7],
  rear:[-30,0,-12.7],rear2:[-10,0,-12.7],corner:[5.8,0,-12.7],cove:[-4,0,-5],
  trail:[-7,0,3],glass:[5.85,0,3.8],front2:[5.8,0,12.85],
  dish:[34.7,0,7],lip:[35.16,.29,7],sap:[35.83,.29,7],
  near:[34,0,3.25],path:[39,0,2.4],pool:[42.83,0,4.7],edge:[43.23,.29,4.9],drink:[43.5,.29,5],
  lower:[31,0,10.5],scent:[36,0,11],far:[50.8,0,12.8],
  border:[20.2,0,12.8],frame:[20.3,0,3],grass:[28,0,1],root:[38,0,0],
  branch:[30,0,-4],cliff:[25,0,-7],west:[20.3,0,-12.8],field:[32,0,-12.7],
  bloom:[42,0,-6],sky:[50.8,0,-12.8],pebble:[48,0,0],gate:[50.8,0,6]
}))site(key,p)
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export const edgeId=(a,b)=>a<b?a+'_'+b:b+'_'+a
function link(a,b,type='flat') {
  const key=edgeId(a,b)
  if(edges[key])return
  const p=sites[a],q=sites[b]
  const points=[p,...(relief[key]||[]),q]
  const lengths=[0]
  for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+dist(points[i-1],points[i]))
  const length=lengths.at(-1)
  edges[key]={key,a,b,type,points,length,lengths}
  links[a].push(b)
  links[b].push(a)
}
function chain(sequence,type) {
  const line=sequence.split(' ')
  for(let j=1;j<line.length;j++)link(line[j-1],line[j],type)
}
chain('queen hub bend turn fork up mouth')
chain('queen back pass eggs split larvae side warm dry pupae')
chain('fork upper down split')
chain('split eggBend eggRoom')
chain('side rise vault end ledge hatch')
chain('pairA hub pairB')
chain('pairC eggs pairD')
chain(bridges.meadow.nodes.join(' '))
chain('mouth grove lane bend2 cross approach ramp')
chain('mouth front pane bin front')
chain('grove bank rim rim2 hatch front2')
chain('lane bank')
chain('rim cross')
chain('rim2 ramp')
chain('hatch ramp')
chain('meadow dish lip sap')
chain('meadow near path pool edge drink')
chain('meadow lower scent east far gate')
chain('lower dish')
chain('lower border')
chain('scent dish')
for (const line of [
  'pane rock moss bush mouth','front bush oak grove','oak stone lane','stone bend2','stone base cross',
  'base trail approach','trail ramp','glass trail cove ridge fern stone','moss grove2 rear fern',
  'moss wall rear rear2 corner glass','rear2 ridge base','cove corner','fern grove2 wall',
  'meadow grass frame','grass near','grass cliff west frame','west field sky pebble gate','field bloom root path',
  'field cliff','root near','bloom pebble','east gate','grass root'
])chain(line,'ground')
chain('base twig wood','branch0')
chain('wood tip','branch1')
chain('oak lookout','branch2')
chain('root branch','branch4')
for(const [key,p] of Object.entries(relief.nodes||{})) sites[key]?.splice(0,3,...p)
// Recompute the lengths after sharing sampled node heights.
for(const e of Object.values(edges)){
  for(let i=1;i<e.points.length;i++)e.lengths[i]=e.lengths[i-1]+dist(e.points[i-1],e.points[i])
  e.length=e.lengths.at(-1)
}
chain(bridges.heath.nodes.join(' '))
chain('heath sand lichen heather heathGlass heathRim heath heathCorner')
// Only permanent tunnels are open from day one. Excavations are added
// separately, according to the work saved for each gallery.
export const tunnels=Object.values(edges)
  .filter(e=>Math.min(sites[e.a][1],sites[e.b][1])<0)
  .map(e=>[sites[e.a],sites[e.b]])
for(const g of galleries)chain(g.nodes.join(' '))
export const homes=['hub','fork','upper','back','eggs','split','larvae','warm','dry','pupae','bend','turn','rise','vault','ledge']
const niches=Object.fromEntries(homes.map(k=>[k,[]]))
for(let i=0;i<80;i++){
  const base=homes[i%homes.length],p=sites[base],j=Math.floor(i/homes.length)
  const key='h'+i
  site(key,[p[0]+(j%3-1)*.92+(i%2?.24:-.24),p[1],p[2]+(j<3?-.63:.62)+(i%3)*.075])
  niches[base].push(sites[key][0])
  link(key,base)
}
// Leave room for the abdomen when a worker turns at the end of a niche.
for(const [base,xs] of Object.entries(niches)){
  const y=sites[base][1]
  tunnels.push([[Math.min(...xs)-.32,y],[Math.max(...xs)+.32,y]])
}

// Additional resting places follow the floors between the original waypoints.
// Keep the original eighty identifiers stable for saves already in progress.
export const homeCount=256
const corridors=['pairA hub queen','turn bend hub','fork turn','fork upper down split',
  'eggs split larvae side warm dry pupae','side rise vault end ledge','back pass eggs']
const beds=[]
for(const line of corridors){
  const nodes=line.split(' ')
  for(let i=1;i<nodes.length;i++){
    const a=nodes[i-1],b=nodes[i],p=sites[a],q=sites[b]
    const parts=Math.ceil(dist(p,q)/1.22)
    for(let j=1;j<parts;j++)beds.push([j*2<parts?a:b,p.map((x,k)=>x+(q[k]-x)*j/parts)])
  }
}
for(let i=80;i<homeCount;i++){
  const [base,p]=beds[(i-80)%beds.length],lane=Math.floor((i-80)/beds.length)
  const key='h'+i
  site(key,[p[0],p[1],11+lane*.83])
  link(key,base)
}

export function sample(e,d) {
  const {points,lengths}=e
  let i=1
  while(i<points.length-1 && lengths[i]<d)i++
  const p=points[i-1],q=points[i]
  const t=Math.max(0,Math.min(1,(d-lengths[i-1])/(lengths[i]-lengths[i-1]||1)))
  return p.map((x,k)=>x+(q[k]-x)*t)
}
// Separate feeding positions around the rim. Use the same arc length for
// the clock, the camera and the legs, including on the way back.
const seats=[.0,-.8,.8,-1.62,1.62,-2.46,2.46,Math.PI]
export const seatCount=seats.length
const dining=seats.map(angle=>{
  const points=[sites.lip],lengths=[0],parts=Math.max(1,Math.ceil(Math.abs(angle)*6))
  for(let i=0;i<=parts;i++){
    const a=angle*i/parts
    const p=[37-1.42*Math.cos(a),.29,7+1.42*Math.sin(a)]
    lengths.push(lengths.at(-1)+dist(points.at(-1),p))
    points.push(p)
  }
  return {a:'lip',b:'sap',type:'dish',points,lengths,length:lengths.at(-1)}
})
function section(m,i) {
  const k=edgeId(m.path[i-1],m.path[i])
  return k==='lip_sap' && m.seat!=null ? dining[m.seat] : edges[k]
}
const timelines=new WeakMap()
export function timeline(m) {
  if(timelines.has(m))return timelines.get(m)
  const times=[m.start]
  for(let i=1;i<m.path.length;i++){
    const e=section(m,i)
    times.push(times[i-1]+(m.wait[i-1]||0)+e.length*mmPerUnit/m.speed)
  }
  timelines.set(m,times)
  return times
}
export const labels={dig:'Gräbt am Fenster',search:'Erkundet',food:'Sammelt Futter',water:'Sucht Wasser',care:'Brutpflege',
  queen:'Versorgt Königin',sort:'Trägt Brut',waste:'Entsorgt Abfall',clean:'Körperpflege',touch:'Fühlerkontakt',
  share:'Nahrungsaustausch',groom:'Gegenseitige Pflege',rest:'Ruht',patrol:'Im Nest'}
export function position(a,t) {
  const m=a.task
  const idle={p:sites[a.home],vector:[a.id%2?1:-1,0,0],turn:0,walking:false,speed:0,resting:true,job:'rest'}
  if(!m || t<m.start || t>=m.end)return idle
  const times=timeline(m)
  let i=0
  while(i+1<times.length && t>=times[i+1])i++
  const key=m.path[i], next=m.path[i+1]
  const dt=t-times[i]-(m.wait[i]||0)
  const returning=i>=m.goal && dt>=0
  const load=(m.cargo && t>=m.take && t<m.drop)?m.cargo:undefined
  const info={job:m.job,where:key,returning,load,turn:0,resting:false,walking:false,speed:0}
  if(!next || dt<0){
    const from=sites[m.path[i-1]]||sites[key]
    const seated=key==='sap' && m.seat!=null
    const to=seated?dining[m.seat].points.at(-1):sites[key]
    const facing=seated?[37,.29,7]:m.face && i===m.goal?sites[m.face]:null
    let vector=facing?to.map((x,k)=>facing[k]-x):to.map((x,k)=>x-from[k])
    if(!Math.hypot(...vector))vector=idle.vector
    const turn=!facing && next && m.path[i-1]===next ? Math.max(0,1+dt/.95):0
    return {...info,p:to,vector,turn,interacting:i===m.goal}
  }
  const e=section(m,i+1), sign=e.a===key?1:-1
  const d=(sign===1?0:e.length)+dt*m.speed/mmPerUnit*sign
  const p=sample(e,d),p0=sample(e,d-.26*sign),p1=sample(e,d+.26*sign)
  const vector=p1.map((x,k)=>x-p0[k])
  const phase=Math.sin(Math.PI*d/e.length)
  const side=(a.id%3-1)*.23*phase
  if(e.type==='flat')p[2]+=side
  return {...info,p,vector,walking:true,speed:m.speed}
}
// Demonstration only. The 250-worker preview has a few scouts travelling the
// complete return route, plus independent resting and patrolling workers.
const examples=new Map()
function expandedWorker(i,t){
  if(!examples.has(i)){
    const explore=i%17===0
    const base=explore?'hub':links['h'+i][0]
    const route=explore?'hub bend turn fork up mouth grove lane bend2 cross approach ramp bridge across meadow lower scent east eastPort heathPort heath sand lichen heather'.split(' '):
      ['h'+i,base]
    if(!explore && i%5===0){
      const g=galleries[i%2]
      route.splice(0,route.length,...g.nodes)
    }else if(!explore && i%4===0){
      const adjacent=links[base].find(k=>!/^h\d+$/.test(k) && sites[k][1]<0)
      if(adjacent)route.push(adjacent)
    }
    const goal=route.length-1
    const task={job:explore?'search':'patrol',start:0,path:route.concat(route.slice(0,-1).reverse()),goal,
      wait:{[goal]:explore?19:3+i%7},speed:explore?9:5}
    task.end=timeline(task).at(-1)
    examples.set(i,{id:i+1,home:route[0],task})
  }
  const a=examples.get(i)
  const m=position(a,(t+i*52.7)%(a.task.end+(i%17===0?8:27)))
  m.returning=false
  return m
}

export function workerAt(s,i,time){
  const seconds=elapsed(s,time)
  if(s.preview && i>=80)return expandedWorker(i,seconds)
  return s.ants?.[i]?position(s.ants[i],seconds):motion(i,seconds,s.runs)
}
