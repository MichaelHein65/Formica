import {decision,deposited,identify,milestone} from './observations.js'
import {yearAt} from './seasons.js'
import {chooseMove,chamberClimate} from './climate.js'
import {heathKeys,inHeath,galleries,digWork,complete} from './web/modules.js'
import {excavation,finishDig} from './modules.js'
import { homeCount, sites, links, edges, edgeId, timeline, seatCount, names } from './web/trails.js'
import { elapsed } from './web/routes.js'
import { dish, cropCapacity, larvae } from './nutrition.js'

const clamp=x=>Math.min(1,Math.max(0,x))
function draw(l) {
  l.seed=(Math.imul(l.seed,1664525)+1013904223)>>>0
  return (l.seed+.5)/4294967296
}
const pick=(l,choices)=>choices[Math.floor(draw(l)*choices.length)]
const halfLife=18*60
const outside=new Set(Object.keys(sites).filter(k=>sites[k][1]>=0))
const candidates=['lookout','wall','rock','pane','moss','wood','tip','grove2','stone','fern','ridge','cove','rear','corner','front2','glass','trail','oak','rear2','bank','rim','twig',
  'border','grass','cliff','west','field','branch','bloom','sky','far','pebble','gate','root','scent','near','east']
const indoor=['hub','turn','fork','upper','back','split','larvae','warm','dry','pupae','rise','vault','ledge']
const distances=new Map()
// Cache exact terrain distances to each goal. Only local choices and trail
// weights vary at runtime. Side trips can end in cul-de-sacs.
function costs(goal) {
  if(distances.has(goal))return distances.get(goal)
  const d={[goal]:0}, open=[goal]
  while(open.length) {
    const a=open.pop()
    for(const b of links[a]) {
      const n=d[a]+edges[edgeId(a,b)].length
      if(d[b]===undefined || n<d[b]) { d[b]=n; open.push(b) }
    }
  }
  distances.set(goal,d)
  return d
}
// Indoor routes never use pheromone weights. Cache the immutable path and
// give callers their own copy for appending the return trip or a second goal.
const indoorPaths=new Map()
function route(l,from,goal,explore=false,guide=false) {
  const key=!explore && !guide?from+'>'+goal:null
  if(key && indoorPaths.has(key))return indoorPaths.get(key).slice()
  const d=costs(goal), result=[from]
  let a=from
  while(a!==goal) {
    let best=Infinity, next
    for(const b of links[a]) {
      if(d[b]>=d[a])continue
      const key=edgeId(a,b)
      const trail=guide?l.trails[key]||0:0
      const score=(d[b]+edges[key].length)*(explore?.78+draw(l)*.44:1)/(1+.42*trail)
      if(score<best){best=score;next=b}
    }
    if(!next)throw Error('Kein Weg von '+a+' nach '+goal)
    result.push(next)
    a=next
  }
  if(key)indoorPaths.set(key,result.slice())
  return result
}
function begin(a,job,start,path,goal,speed,wait,details={}) {
  const m={job,start,path,goal,speed,wait,...details}
  const times=timeline(m)
  m.reach=times[goal]
  m.end=times.at(-1)+(wait[path.length-1]||0)
  a.task=m
  return m
}
function visit(l,a,job,t,key,pause,face) {
  const path=route(l,a.home,key), goal=path.length-1
  const m=begin(a,job,t,path.concat(path.slice(0,-1).reverse()),goal,5+draw(l)*5,{[goal]:pause})
  if(face)m.face=face
  return m
}
function meet(l,a,b,t,job,index) {
  const [x,y]=index?['pairC','pairD']:['pairA','pairB']
  const pause=job==='share'?25:job==='groom'?32:10
  const m=visit(l,a,job,t,x,pause,y), n=visit(l,b,job,t,y,pause,x)
  const delay=Math.abs(m.reach-n.reach)
  const early=m.reach<n.reach?m:n
  for(let i=0;i<timeline(early).length;i++)timeline(early)[i]+=delay
  early.start+=delay
  early.reach+=delay
  early.end+=delay
  // Synchronise the contact after both have arrived.
  m.partner=b.id
  n.partner=a.id
  m.donor=true
  m.contact=m.reach+pause
}
function choosePlace(s,a,t) {
  const {life:l,modules:{meadow,heath}}=s
  if(heath.connected && !heath.draining){
    const unexplored=heathKeys.filter(k=>l.visits[k]==null)
    const attraction=.22+clamp((heath.moisture-meadow.moisture)/100)*.18
    if(draw(l)<(unexplored.length?.62:attraction))return pick(l,unexplored.length?unexplored:heathKeys)
  }
  let best=-1, target
  for(let i=0;i<6;i++) {
    const key=pick(l,candidates)
    const recent=l.visits[key]
    const recentDeadEnd=t-(a.deadEnds[key]??-Infinity)<7200
    const score=(recent==null?2:clamp((t-recent)/3600))*a.curiosity+draw(l)-(recentDeadEnd?1:0)
    if(score>best){best=score;target=key}
  }
  return target
}

function excursion(s,a,t,job,goal,kind,amount,activity=1) {
  const l=s.life
  const scout=job==='search'
  let path
  const memory=goal==='cliff'?a.dropMemory:a.memory
  if(job==='food' && memory && draw(l)<.62+Math.min(.3,a.experience*.02)) {
    path=memory.slice()
  } else {
    path=route(l,a.home,goal,scout,job==='food')
  }
  if(scout && goal==='sap') {
    // The scent is investigated from one of several approaches.
    const via=pick(l,['near','lower','dish'])
    path=route(l,a.home,via,true).concat(route(l,via,goal).slice(1))
  }
  // A scout can leave the destination route to sample an unfamiliar spur.
  // Never send a returning carrier down that detour a second time.
  const back=path.slice(0,-1).reverse()
  if(scout && goal!=='sap' && draw(l)<a.curiosity){
    for(let i=path.length-2;i>0;i--) {
      const k=path[i]
      if(!outside.has(k))continue
      const extra=links[k].filter(b=>outside.has(b) && !inHeath(b) && !path.includes(b) && !['lip','edge','bridge','across'].includes(b) &&
        t-(l.visits[b]??-Infinity)>180 && t-(a.deadEnds[b]??-Infinity)>7200)
      if(extra.length){path.splice(i+1,0,pick(l,extra),k);break}
    }
  }
  const stop=path.length-1
  const wait={[stop]:kind?58+34*draw(l):job==='water'?23+30*draw(l):5+24*draw(l)}
  if(scout) {
    for(let i=1;i<stop;i++){
      if(path[i-1]===path[i+1] || outside.has(path[i]) && draw(l)<.28)wait[i]=1+draw(l)*7
    }
  }
  const speed=(scout?5+6*draw(l):15.6+4.8*draw(l))*(.4+.6*activity)
  const start=t+draw(l)*13
  const options={outside:true}
  if(goal==='sap'){
    const occupied=new Set(s.adults.map(x=>x.ant?.task?.seat))
    const preferred=kind==='protein'?[1,3,5,0,2,4,6,7]:[2,0,4,6,1,3,5,7]
    options.seat=preferred.find(n=>!occupied.has(n))??(a.id%seatCount)
  }
  const m=begin(a,job,start,path.concat(back),stop,speed,wait,options)
  const times=timeline(m)
  m.take=m.reach+wait[stop]
  m.drop=times.find((time,i)=>i>stop&&!outside.has(m.path[i]))??m.end
  if(kind) {
    m.cargo=kind
    if(s.drop!==undefined)m.signalRoll=draw(l)
    s.supply.runs.push({source:goal,id:a.id,i:a.id-1,start,pickup:m.take,arrival:m.drop,kind,amount,picked:false})
  }
  if(job==='waste'){
    m.cargo='waste'
    m.take=start
    m.drop=m.reach
  }
  a.ready=m.end+(l.phase==='hunger'?25+draw(l)*120:60+draw(l)*300)
}

function progress(s,a,t,record,year) {
  const l=s.life,m=a.task
  if(!m && year.resting)return
  const working=m?clamp((Math.min(t,m.end)-Math.max(t-60,m.start))/60):0
  const outsideTime=m?.outside?working:0
  // A short trip only consumes its active seconds. Long food deprivation
  // gradually reduces recovery rather than exhausting the scouts in an hour.
  const recovery=.009*(1-.72*clamp(s.supply.deficit/1440))
  a.energy=clamp(a.energy+recovery*(1-working)-working*(m?.outside ? .026 : .007))
  a.hunger=clamp(a.hunger+.002*year.metabolic+outsideTime*.005-(s.supply.crop>0?.006*(1-outsideTime):0))
  if(!m)return
  if(m.job==='care' && m.reach<=t && m.reach>t-60 && s.brood.some(b=>b.laid===m.egg))
    milestone(s,a.id,'care',Math.round(s.routeStart+m.reach*1000))
  if(m.outside) {
    const times=timeline(m)
    const exit=m.path.findIndex(k=>outside.has(k))
    if(exit>=0 && times[exit]<=t && times[exit]>t-60)
      milestone(s,a.id,'outside',Math.round(s.routeStart+times[exit]*1000))
    for(let j=1;j<=m.goal && times[j]<=t;j++){
      if(times[j]<=t-60)continue
      const key=m.path[j]
      if(outside.has(key))l.visits[key]=times[j]
      if(m.job==='search' && links[key].length===1 && key!=='sap')a.deadEnds[key]=times[j]
      if(key==='across' && !l.crossed){
        l.crossed=true
        l.novel=t+1800
        record(s,'Eine Kundschafterin hat die Wiesenarena erreicht.')
      }
      if(key===m.path[m.goal] && names[key] && !l.seen[key]){
        l.seen[key]=true
        if(m.job==='search' && key!=='sap')record(s,'Erstmals erkundet · '+names[key]+'.')
      }
    }
    if(m.path[m.goal]==='cliff' && m.reach<=t && m.reach>t-60 && s.drop && !l.dropFound){
      l.dropFound=true
      l.fresh=t+1200
      record(s,'Eine Arbeiterin hat den Zuckertropfen am Moos entdeckt.')
    }
    if(m.path[m.goal]==='sap' && m.reach<=t && m.reach>t-60 && (s.food>0 || m.mark) && !l.found){
      l.found=true
      l.fresh=t+1200
      record(s,'Eine Kundschafterin hat Nahrung an der Schale entdeckt.')
    }
    if(m.mark) {
      for(let j=m.goal+1;j<times.length;j++) {
        if(times[j]>t || times[j]<=t-60 || !outside.has(m.path[j-1]))continue
        const k=edgeId(m.path[j-1],m.path[j])
        l.trails[k]=Math.min(1,(l.trails[k]||0)+m.mark)
      }
    }
    if(m.job==='waste' && m.drop<=t && !m.done){
      m.done=true
      l.dump++
      if(l.dump===1)record(s,'Die Arbeiterinnen haben einen Abfallplatz außerhalb des Nests angelegt.')
    }
  }
  if(m.donor && !m.done && m.contact<=t) {
    m.done=true
    const b=s.adults.find(x=>x.ant?.id===m.partner)?.ant
    if(b && b.task?.partner===a.id) {
      if(m.job==='share') {
        const amount=Math.min(a.crop*.45,1.25-b.crop,.24)
        if(amount>0){
          a.crop-=amount
          b.crop+=amount
          b.hunger=clamp(b.hunger-amount)
          l.exchanges++
        }
      }
      if(a.memory && !b.memory && draw(l)<.6)b.informed=t+900
      if(m.job==='groom')a.dirt=b.dirt=0
      l.contacts++
    }
  }
  if(m.job==='sort' && !m.done && m.drop<=t) {
    m.done=true
    const batch=s.brood.find(b=>b.laid===m.egg)
    if(batch) {
      deposited(s,a,batch)
      batch.place=m.path[m.goal]
      l.moves++
      if(l.moves===1 || t-l.lastMove>21600) {
        record(s,'Brut umgelagert · '+names[batch.place]+(m.reason?' ('+m.reason+')':'')+'.')
        l.lastMove=t
      }
    }
  }
  if(t>=m.end) {
    if(m.job==='dig')finishDig(s,m,record)
    if(m.outside) {
      a.experience++
      a.dirt=clamp(a.dirt+.12)
    } else if(m.job==='clean')a.dirt=0
  }
}

// Individual crop shares partition the existing colony reserve. Reconcile
// deliveries, metabolic draw and queen meals without a second source of food.
function balance(ants,total) {
  let sum=0
  for(const a of ants)sum+=a.crop
  if(Math.abs(sum-total)<1e-10)return
  if(sum>total) {
    for(const a of ants)a.crop*=total/sum
  } else {
    const free=ants.length*1.25-sum
    const share=free>0?clamp((total-sum)/free):0
    for(const a of ants)a.crop+=(1.25-a.crop)*share
  }
}
function roster(s) {
  const l=s.life, ants=[]
  for(let i=0;i<s.workers;i++) {
    const adult=s.adults[i]
    if(!adult)continue
    if(!adult.ant) {
      const id=++l.serial
      adult.ant={id,home:'h'+((id-1)%homeCount),curiosity:draw(l),energy:.6+.4*draw(l),
        hunger:draw(l)*.3,crop:0,experience:0,deadEnds:{},ready:0,task:null,dirt:draw(l)*.4,rest:0}
    }
    identify(s,adult)
    ants.push(adult.ant)
  }
  return ants
}
export function initLife(s) {
  if(s.life || !s.health)return
  const t=elapsed(s,s.time)
  s.life={seed:(s.start^0x6ab59123)>>>0,serial:0,visits:{},trails:{},seen:{},found:false,crossed:false,
    novel:t+1800,fresh:0,contacts:0,exchanges:0,moves:0,dump:0,waste:0,phase:'new',lastMove:0}
  const ants=roster(s)
  for(const r of s.supply.runs)if(ants[r.i])r.id=ants[r.i].id
  balance(ants,s.supply.crop)
  decide(s,ants,t)
}
export function stepLife(s,record,rooms,year) {
  const l=s.life, t=elapsed(s,s.time)
  for(const key in l.trails) {
    l.trails[key]*=Math.pow(.5,60/halfLife)
    if(l.trails[key]<.012)delete l.trails[key]
  }
  const ants=roster(s)
  s.supply.crop=Math.min(s.supply.crop,cropCapacity(s))
  balance(ants,s.supply.crop)
  for(const a of ants)progress(s,a,t,record,year)
  for(const a of ants)if(a.task && t>=a.task.end)a.task=null
  if(!s.food)l.found=false
  if(s.drop===0)l.dropFound=false
  l.waste+=s.workers*year.activity/7200
  decide(s,ants,t,rooms,year)
}
// The drop is initially investigated by scouts. Once found, personal
// memory and the local trails at the two approaches bias subsequent trips.
function chooseDrop(l,a,free){
  if(!l.dropFound)return draw(l)<.06+.20*a.curiosity
  if(free<=1e-8)return true
  const trail=goal=>Math.max(...links[goal].map(k=>l.trails[edgeId(k,goal)]||0))
  const drop=1+(a.dropMemory?2:0)+2*trail('cliff')
  const bowl=1+(a.memory?2:0)+2*trail('sap')
  return draw(l)<drop/(drop+bowl)
}
function decide(s,ants,t,rooms,year=yearAt(s)) {
  const l=s.life,f=s.supply
  // Existing routes finish at their original speed, even at the boundary.
  if(year.resting){l.phase='winter';return}
  const cap=cropCapacity(s)
  let freeDrop=s.drop||0
  let crop=f.crop,protein=f.protein,free=dish*s.food/100
  for(const r of f.runs) {
    if(!r.picked){
      if(r.source==='cliff')freeDrop-=r.amount
      else free-=r.amount
    }
    if(r.kind==='protein')protein+=r.amount
    else crop+=r.amount
  }
  if(crop>=.82*cap)f.collecting=false
  else if(crop<=.68*cap)f.collecting=true
  const target=.32*year.laying+.045*larvae(s)*year.growth
  const hungry=(!s.food && f.crop<cap*.3) || f.deficit>30
  const calm=Math.cos(t/920 + s.start%17)>.84
  const phase=hungry?'hunger':t<l.fresh?'fresh':t<l.novel?'new':
    f.collecting || protein<target*.45?'refill':calm?'quiet':Math.sin(t/531)>0?'explore':'full'
  l.phase=phase
  const [min,max]={hunger:[3,8],fresh:[2,6],new:[2,7],refill:[2,5],quiet:[0,1],explore:[1,4],full:[0,3]}[phase]
  if(l.change==null || t>=l.change || l.previous!==phase) {
    l.limit=min+Math.floor(draw(l)*(max-min+1))
    l.change=t+120+draw(l)*180
    l.previous=phase
  }
  const limit=Math.min(Math.max(1,ants.length-2),Math.max((hungry||f.collecting||protein<target*.45)?1:0,Math.round(l.limit*Math.sqrt(ants.length/20)*year.activity)))
  let active=0, water=false, queen=false, sorting=false, pairs=0
  const idle=[]
  for(let i=0;i<ants.length;i++){
    const a=ants[i],m=a.task
    if(m) {
      if(m.outside)active++
      if(m.job==='water')water=true
      if(m.job==='queen')queen=true
      if(m.job==='sort')sorting=true
      if(m.donor)pairs++
    } else {
      const age=Math.max(0,(s.time-s.adults[i].born)/86400000)
      a.score=draw(l)+a.curiosity*.34+a.energy*.42+Math.min(.24,age/120)-a.hunger*.18+
        (a.informed>t?.35:0)+(a.memory && f.collecting?.23:0)
      idle.push(a)
    }
  }
  if(!idle.length)return
  // Always keep a nurse near the queen when a meal is due.
  if(!queen && s.reserve<66 && f.crop>0 && (f.lastMeal==null || s.time-f.lastMeal>=3540000)) {
    visit(l,idle.pop(),'queen',t,'queen',40,'eggs')
  }
  if(year.activity>.6 && idle.length && !ants.some(a=>a.task?.job==='dig')){
    const gallery=excavation(s)
    if(gallery){
      const k=Math.floor(s.modules.forest[gallery.chamber]/digWork)
      const m=visit(l,idle.pop(),'dig',t,gallery.nodes[k],65+draw(l)*45,gallery.nodes[k+1])
      m.gallery=gallery.chamber
    }
  }
  if(year.activity>.35 && !sorting && idle.length && s.brood.length) {
    const move=chooseMove(s,rooms||chamberClimate(s),ants)
    if(move){
      const {batch,dest,reason}=move,source=batch.place||'pass'
      const a=idle.pop(),path=route(l,a.home,source),i=path.length-1
      decision(s,a,move)
      delete batch.candidate
      path.push(...route(l,source,dest).slice(1))
      const goal=path.length-1
      path.push(...route(l,dest,a.home).slice(1))
      const m=begin(a,'sort',t,path,goal,3.8,{[i]:8,[goal]:14},{egg:batch.laid,cargo:'brood',reason})
      m.take=timeline(m)[i]+8
      m.drop=m.reach
    }
  }
  while(active<limit && idle.length) {
    let best=-1
    for(let i=0;i<idle.length;i++){
      const a=idle[i]
      if(a.ready>t || a.rest>t && !hungry || a.energy<.28)continue
      if(best<0 || a.score>idle[best].score)best=i
    }
    if(best<0)break
    const a=idle.splice(best,1)[0]
    const needProtein=protein<target*.45 && (free>1e-8 || freeDrop<=1e-8)
    const need=needProtein || f.collecting && crop<cap*.82
    const investigate=!l.found && (draw(l)<(hungry?.17:.48) || active===0)
    if(l.waste>=1 && (active>0 || !need)){
      l.waste--
      excursion(s,a,t,'waste','bin',null,0,year.activity)
    } else if(need && !needProtein && freeDrop>1e-8 && chooseDrop(l,a,free)){
      const amount=Math.min(freeDrop,.65,cap*.86-crop)
      excursion(s,a,t,l.dropFound?'food':'search','cliff','sugar',amount,year.activity)
      freeDrop-=amount
      crop+=amount
    } else if((need && (l.found || investigate)) || investigate){
      const kind=needProtein?'protein':'sugar'
      const amount=need?Math.min(free,needProtein?Math.min(.32,target-protein):Math.min(.65,cap*.86-crop)):0
      const job=l.found && (a.memory || a.informed>t || l.trails.dish_lip || draw(l)<.6)?'food':'search'
      excursion(s,a,t,job,'sap',amount>1e-8?kind:null,amount,year.activity)
      if(amount>1e-8) {
        free-=amount
        if(needProtein)protein+=amount
        else crop+=amount
      }
    } else if(!water && draw(l)<(s.water<25?.32:.11)){
      excursion(s,a,t,'water','drink',null,0,year.activity)
      water=true
    } else excursion(s,a,t,'search',choosePlace(s,a,t),null,0,year.activity)
    active++
  }
  // Alternate rest, nursing, exploration and actual two-body encounters.
  const available=idle.filter(a=>a.rest<=t && a.energy>.14 && (year.activity===1 || draw(l)<year.activity))
  if(pairs===0 && available.length>=2 && draw(l)<.59) {
    const donor=available.reduce((a,b)=>a.crop>b.crop?a:b)
    available.splice(available.indexOf(donor),1)
    const recipient=available.splice(Math.floor(draw(l)*available.length),1)[0]
    const job=donor.crop>.08 && recipient.crop<1.19 && draw(l)<.55?'share':
      donor.dirt+recipient.dirt>.4?'groom':'touch'
    meet(l,donor,recipient,t,job,draw(l)>.5)
  }
  // Keep the worker and her target paired through server snapshots.
  const tending=new Set(ants.map(a=>a.task?.egg))
  const unattended=s.brood.filter(b=>!tending.has(b.laid))
  const destinations=complete(s,galleries[0])?indoor.concat(galleries.filter(g=>complete(s,g)).map(g=>g.chamber)):indoor
  for(const a of available){
    const r=draw(l)
    if(r<.48)a.rest=t+60+draw(l)*(calm?620:270)
    else if(r<.65)visit(l,a,'clean',t,a.home,22+draw(l)*70)
    else if(r<.8 && unattended.length){
      const batch=pick(l,unattended)
      unattended.splice(unattended.indexOf(batch),1)
      const m=visit(l,a,'care',t,batch.place||'pass',18+draw(l)*56)
      m.egg=batch.laid
    }
    else visit(l,a,'patrol',t,pick(l,destinations),5+draw(l)*25)
  }
}
export function lifeStatus(s) {
  const l=s.life
  if(!l)return {}
  const ants=s.adults.filter(x=>x.ant).map(({born,ant:{id,home,curiosity,experience,hunger,energy,crop,task,memory,dropMemory}})=>({id,home,curiosity,experience,hunger,energy,crop,task,born,entered:id<=20 && born<=s.routeStart,knows:!!memory || !!dropMemory,knowsDrop:!!dropMemory,knowsDish:!!memory}))
  const broodSites=s.brood.map(b=>({place:b.place||'pass',stage:b.stage,count:b.count,laid:b.laid,progress:b.progress}))
  const {phase,trails,contacts,exchanges,moves,dump,visits}=l
  return {ants,broodSites,activity:{phase,trails,contacts,exchanges,moves,dump,visited:Object.keys(visits).length}}
}
