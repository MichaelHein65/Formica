import {t,locale,num as fmt} from './i18n.js'
import {galleries,digWork} from './modules.js'
import {createFrame} from './render.js'
import * as T from './three.module.js'
import { role } from './routes.js'
import { workerAt, labels, names, sites } from './trails.js'
import { habitat } from './habitat.js'

const $ = q=>document.querySelector(q)
const area=$('#scene'), world=$('.world'), marker=$('#marker')
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(33,1.5,.04,500)
const point=new T.Vector3(), target=new T.Vector3()
const ray=new T.Raycaster()
const views={
  wald:['Gesamtanlage',0,0,0,143,.01,.205],
  follow:['Sammlerin',0,0,0,10,0,.24],
  room:['Kammer',0,0,12.25,11,0,.045],
  nest:['Königin',-36.5,-10.28,12.25,8,.06,.085],
  mist:['Nestzone',-33,-7,11,34,-.03,.05],
  nursery:['Brutkammer',-23,-10.18,12,22.5,0,.03],
  spoil:['Aushub am Nesteingang',-38.6,.15,10,12,.1,1.05],
  galleries:['Grabgänge',-17,-10.7,12,23,0,.04],
  eastTube:['Heideübergang',58,2.4,10.5,50,-.04,.34],
  heath:['Heidearena',80.5,2,2,48,.03,.35],
  tube:['Rampen und Röhre',13,2.4,7,49,-.04,.34],
  drop:['Zuckertropfen am Moos',25,5.1,-7,9,-.65,1.14],
  feed:['Futterstelle',37,.55,7,13,-.34,.5],
  water:['Tränke',45,2,5,16,.22,.38],
  anlage:['Wiesenarena',34,3,3,45,-.18,.39]
}
let brood, macro=null
let state, received, driver, frame, renderer, focusKey='wald', follow=0, preview=false
let roomId,followingId, showTrails=false, scoutMode=false, lastObservation=''
let yaw=.01,pitch=.205,distance=132,endYaw=yaw,endPitch=pitch,endDistance=distance
const limit=(v,min,max)=>Math.min(max,Math.max(min,v))
let expanded=false
const previewModules={forest:Object.fromEntries(galleries.map(g=>[g.chamber,g.points.length*digWork])),
  meadow:{moisture:51},heath:{moisture:42,connected:true}}
function extended(){return preview?expanded:!!state?.modules?.heath.connected}
function far() {return extended()?Math.max(163,302/camera.aspect):Math.max(143,216/camera.aspect)}
function resize() {
  const w=world.clientWidth,h=world.clientHeight
  camera.aspect=w/h
  camera.updateProjectionMatrix()
  if(focusKey==='wald') endDistance=far()
  else if(focusKey in views) endDistance=views[focusKey][4]*Math.max(1,1.46/camera.aspect)
  renderer?.setPixelRatio(Math.min(1.75,devicePixelRatio,2100/w))
  renderer?.setSize(w,h,false)
}
function updateLabels(name){
  focusKey=name
  macro=null
  $('#broodViews').hidden=name!=='nursery'
  $('#observer').hidden=name!=='follow' || !state?.ants || preview
  $('#scout').setAttribute('aria-pressed',String(name==='follow' && scoutMode))
  $('#sceneName').textContent=t(views[name]?.[0])||t('Freie Kamera')
  document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===name))
}
function bestWorker(scout) {
  const time=state.now+performance.now()-received
  let best=Infinity, choice=0
  for(let i=0;i<state.workers;i++){
    if(!state.ants && role(i)!=='food')continue
    const a=state.ants?.[i],m=workerAt(state,i,time)
    const priority=scout?['search','water','food','waste']:['food','search','water','waste']
    const index=priority.indexOf(a?.task?.job)
    const score=state.ants?(index<0?60:10*index)+(m.resting?4:0)+(m.walking?0:1)+(m.p[1]<0?2:0):
      m.walking&&!m.resting?Math.abs(m.p[0]+5)+(m.returning?60:0):m.resting?140+m.untilDeparture:185
    if(score<best){best=score;choice=i}
  }
  return choice
}

function roomLabel(id){
  const c=state?.chambers?.[id]
  return c?t(names[id])+' · '+fmt(c.temp)+' °C · '+fmt(c.moisture)+' %':t(names[id])
}
const webglError='Die 3D-Ansicht benötigt WebGL 2. Aktiviere die Grafikbeschleunigung im Browser.'
export function localizeScene(){
  $('#sceneName').textContent=focusKey==='room'?roomLabel(roomId):t(views[focusKey]?.[0]||'Freie Kamera')
  lastObservation=''
  if(world.querySelector('p'))world.querySelector('p').textContent=t(webglError)
}
export function focus(name,id) {
  if(name==='room'){
    if(preview || !state?.chambers?.[id] || !sites[id])return
    roomId=id
  }
  if(name==='scout'||name==='follow') {
    if(!state)return
    scoutMode=name==='scout'
    name='follow'
    if(state){
      follow=id==null?bestWorker(scoutMode):state.ants.findIndex(a=>a.id===id)
      if(follow<0 || follow>=state.workers)return
      followingId=state.ants?.[follow]?.id
    }
  }
  if(!views[name])return
  if((name==='heath'||name==='eastTube') && !extended())return
  const [,x,y,z,dist,angle,tilt]=views[name]
  let zoom=dist
  target.set(name==='wald' && extended()?22.5:x,y,z)
  if(name==='room'){
    const [cx,cy]=sites[id]
    target.set(id==='queen'?-36:cx,cy+.35,12.25)
  }
  if(name==='nursery' && expanded){target.set(-18.5,-10.65,12);zoom=24}
  endYaw=angle;endPitch=tilt
  endDistance=name==='wald'?far():zoom*Math.max(1,1.46/camera.aspect)
  updateLabels(name)
  if(name==='room')$('#sceneName').textContent=roomLabel(roomId)
}
export function watchEgg(laid){
  focus('nursery')
  macro='egg-'+laid
}
export const show=focus
export function sync(data){
  if(data===state)return
  if(!data.started && state && !state.started) data.routeStart=state.routeStart
  const previous=extended()
  state=data
  if(focusKey==='room'){
    if(state.chambers?.[roomId])$('#sceneName').textContent=roomLabel(roomId)
    else focus('wald')
  }
  if(previous!==extended() && (focusKey==='wald'||target.x>52))focus('wald')
  $('#follow').disabled=!data.health||!data.workers
  $('#scout').disabled=$('#trails').disabled=preview || !data.ants?.length || !data.health
  if(focusKey==='follow' && followingId && !preview) {
    follow=data.ants?.findIndex(a=>a.id===followingId)??-1
    if(follow<0 || follow>=state.workers)focus('wald')
  }
  data.showTrails=showTrails
  received=performance.now()
}
export function setPreview(value,large=false) {
  expanded=large
  preview=value
  $('#scout').disabled=$('#trails').disabled=preview || !state?.ants?.length || !state.health
  area.classList.toggle('preview',value)
}
$('#scout').onclick=()=>state && focus('scout')
$('#trails').onclick=()=>{
  if(!state)return
  showTrails=!showTrails
  state.showTrails=showTrails
  $('#trails').setAttribute('aria-pressed',String(showTrails))
  $('#trail-note').hidden=!showTrails
}
function place() {
  camera.position.setFromSphericalCoords(distance,Math.PI/2-pitch,yaw).add(point)
  // The removable lids clear the view when looking down into either tank.
  for(const entry of scene.children) if(entry.userData.lid) entry.visible=distance>93&&pitch<.36 && (!entry.userData.heath || extended())
  camera.lookAt(point)
  camera.updateMatrixWorld()
}
function bound() {
  target.x=limit(target.x,-51,extended()?96:51)
  target.y=limit(target.y,-14,14)
  target.z=limit(target.z,-11,14)
  if(target.y<-.05) target.z=Math.max(target.z,11.8)
  if (target.y>=-.05 && target.y<.2) target.y=.2
}
function pick(x,y) {
  const r=area.getBoundingClientRect()
  ray.setFromCamera({x:2*(x-r.left)/r.width-1,y:1-2*(y-r.top)/r.height},camera)
  const hit=ray.intersectObjects(scene.children.filter(m=>m.visible && m.isMesh && !m.material.transparent && !m.isInstancedMesh),false)[0]
  if(hit && hit.point.y> -15 && Math.abs(hit.point.x)<52.4) return hit.point
  const plane=new T.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new T.Vector3()),point)
  return ray.ray.intersectPlane(plane,new T.Vector3())||point
}
function dolly(factor,px,py){
  const next=limit(endDistance/factor,2.5,far())
  if(next>=far()-.01) return focus('wald')
  if(focusKey==='follow'){ endDistance=next; return }
  if(px!==undefined && factor>1) {
    const hit=pick(px,py)
    target.lerp(hit,Math.min(.66,1-next/endDistance))
    const offset=camera.position.clone().sub(hit).dot(camera.getWorldDirection(new T.Vector3()).negate())
    if(distance>12&&offset<distance*.96)target.z=hit.z
  }
  if(factor<1)target.lerp(new T.Vector3(),Math.max(0,next/far()-.56)*.55)
  endDistance=next
  bound()
  if(target.y>=0)endPitch=Math.max(endPitch,.08)
  updateLabels('free')
}
$('#plus').onclick=()=>dolly(1.45)
$('#minus').onclick=()=>dolly(1/1.45)
$('#scale').onclick=()=>focus('wald')
area.addEventListener('wheel',e=>{
  if(e.target.closest('button'))return
  e.preventDefault()
  dolly(Math.exp(limit(-e.deltaY*(e.ctrlKey?.012:.0028),-.42,.42)),e.clientX,e.clientY)
},{passive:false})
area.ondblclick=e=>{
  if(e.target.closest('button'))return
  target.copy(pick(e.clientX,e.clientY))
  bound()
  endDistance=limit(endDistance*.32,4,36)
  updateLabels('free')
}
const pointers=new Map()
area.oncontextmenu=e=>e.preventDefault()
area.onpointerdown=e=>{
  if(e.target.closest('button'))return
  area.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,[e.clientX,e.clientY])
}
area.onpointermove=e=>{
  const prev=pointers.get(e.pointerId)
  if(!prev)return
  const x=e.clientX,y=e.clientY
  const dx=x-prev[0],dy=y-prev[1]
  pointers.set(e.pointerId,[x,y])
  if(pointers.size===2) {
    const [u,v]=[...pointers].find(([id])=>id!==e.pointerId)[1]
    dolly(Math.hypot(u-x,v-y)/Math.max(1,Math.hypot(u-prev[0],v-prev[1])),(x+u)/2,(y+v)/2)
  } else if((e.buttons&2)||e.shiftKey||$('#orbit').getAttribute('aria-pressed')==='true'){
    endYaw=limit(endYaw-dx*.006,-1.15,1.15)
    endPitch=limit(endPitch+dy*.006,target.y<0?-.29:.04,target.y<0?.45:1.25)
  } else {
    const size=.59*endDistance/area.clientHeight
    target.addScaledVector(new T.Vector3().setFromMatrixColumn(camera.matrixWorld,0),-dx*size)
    target.addScaledVector(new T.Vector3().setFromMatrixColumn(camera.matrixWorld,1),dy*size)
    bound()
  }
  updateLabels('free')
}
area.onlostpointercapture=e=>pointers.delete(e.pointerId)
$('#orbit').onclick=e=>{
  const b=e.currentTarget
  b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'))
}
$('#expand').onclick=async()=>{
  if(document.fullscreenElement)return document.exitFullscreen()
  try {await area.requestFullscreen()} catch {area.classList.toggle('full')}
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')area.classList.remove('full')})
let last=0
function draw(now) {
  requestAnimationFrame(draw)
  if(!state||now-last<16)return
  const time=state.now+now-received
  if (focusKey==='follow' && !preview && (!state.health || follow>=state.workers)) focus('wald')
  if (focusKey==='follow') {
    const a=preview?null:state.ants?.[follow]
    const {p,returning,walking,load,speed,resting,job,where}=workerAt(preview?{...state,ants:null,runs:undefined}:state,follow,time)
    if(a) {
      const age=Math.max(0,(time-a.born)/86400000)
      const location=t(names[where]) || (p[1]<0?'Nest':p[0]<7?t('Waldterrarium'):p[0]>=64?t('Heidearena'):p[0]>52?t('Heideübergang'):p[0]>19?t('Wiesenarena'):t('Röhre'))
      const msg=t('Arbeiterin')+' '+a.id+' · '+location+' · '+(age<1?Math.floor(age*24)+' '+t('Std.'):Math.floor(age)+' '+t('Tage'))+(a.entered?' '+t('seit Einzug'):' '+t('seit erfasstem Beginn'))+' · '+a.experience+' '+t('Ausflüge')+
        ' · '+t('Energie')+' '+Math.round(a.energy*100)+' % · '+t('Hunger')+' '+Math.round(a.hunger*100)+' % · '+t('Erkundungsneigung')+' '+Math.round(a.curiosity*100)+' %'+
        ' · '+t('Kropf')+' '+Math.round(a.crop*80)+' %'+(a.knowsDish?' · '+t('Schale bekannt'):'')+(a.knowsDrop?' · '+t('Moosweg bekannt'):'')
      if(msg!==lastObservation){$('#observer').textContent=msg;lastObservation=msg}
    }
    target.set(p[0],p[1]+.28,p[2])
    endPitch=.06+.24*limit((p[1]+2)/2,0,1)
    if(a){
      const what=load?({sugar:t('Zucker im Kropf'),protein:t('Trägt Eiweiß'),brood:t('Trägt Brut'),waste:t('Trägt Abfall')})[load]:
        resting?t('Ruht'):returning?t('Rückweg'):job==='search'&&!walking?t('Prüft die Umgebung'):t(labels[job])
      $('#sceneName').textContent=t('Nr.')+' '+a.id+' · '+what+(walking?' · '+fmt(speed)+' mm/s':'')
    } else $('#sceneName').textContent=t('Sammlerin')+' '+(follow+1)+' · '+(resting?t('Im Nest'):returning?
      (walking?(load==='protein'?t('Mit Eiweiß zum Nest'):load?t('Mit Zucker im Kropf'):t('Rückweg')):t('Im Nest')):
      (walking?t('Zur Futterstelle'):t('An der Schale')))+(walking?' · '+fmt(speed)+' mm/s':'')
  }
  const k=1-Math.exp(-Math.min(.14,(now-last)/1000)*10)
  last=now
  distance+=(endDistance-distance)*k
  yaw+=(endYaw-yaw)*k
  pitch+=(endPitch-pitch)*k
  point.lerp(target,k)
  place()
  const pin=new T.Vector3(-36.5,-10.28,14.4).project(camera)
  marker.hidden=!state.health || distance<58 || pin.z>1
  marker.style.left=50+pin.x*50+'%'
  marker.style.top=50-pin.y*50+'%'
  $('#scale').textContent=(far()/endDistance).toLocaleString(locale,{maximumFractionDigits:1})+'×'
  $('#minus').disabled=endDistance>=far()
  $('#plus').disabled=endDistance<=2.5
  if(showTrails && !preview && state.activity) {
    const n=Object.keys(state.activity.trails).length
    const note=n?t('Goldene Linien zeigen die Stärke der Duftspuren auf {0} Wegabschnitten.',n):t('Derzeit sind keine Duftspuren aktiv.')
    if($('#trail-note').textContent!==note)$('#trail-note').textContent=note
  }
  $('#trail-note').hidden=!showTrails||preview
  brood=driver(preview?{...state,preview:true,ants:null,activity:null,broodSites:null,runs:undefined,modules:expanded?previewModules:undefined,workers:expanded?250:80,health:100,stages:[16,19,15],food:100,water:92}:state,time,camera,gl.height)
  if(focusKey==='nursery')updateBrood()
  frame()
}
const stages=['Eier','Larven','Puppen']
const buttons=[...document.querySelectorAll('[data-stage]')]
for(const b of buttons)b.onclick=()=>{macro=b.dataset.stage}
function updateBrood(){
  const {items,action,carrier}=brood
  for(const [i,b] of buttons.entries()){
    const n=items.filter(a=>a.stage===i).length
    const text=i===3?t('Brutpflege'):t(stages[i])+' · '+n
    if(b.textContent!==text)b.textContent=text
    b.disabled=i===3?!action:!n
    const pressed=String(macro===b.dataset.stage)
    if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed)
  }
  const title=$('#sceneName')
  if(macro===null){
    // Frame the visible brood, including the time between pickup and the
    // next server snapshot. Leave the keeper's free camera untouched.
    let text=items.length?t('Brutkammer'):t('Brutkammer · Noch keine Brut')
    if(!preview && items.length){
      let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity
      for(const item of items){
        const {x,y}=item.moving||item
        left=Math.min(left,x);right=Math.max(right,x)
        bottom=Math.min(bottom,y);top=Math.max(top,y)
      }
      target.set((left+right)/2,(bottom+top)/2+.45,12.25)
      endDistance=Math.max(11,(right-left+6)*1.6,(top-bottom+4)*1.9)*Math.max(1,1.46/camera.aspect)
      const place=items[0].place
      if(carrier)text=t('Bruttransport')
      else if(items.every(a=>a.place===place))text=roomLabel(place)||t('Bei der Königin')
    }
    if(title.textContent!==text)title.textContent=text
    return
  }
  const care=macro==='care'
  const single=macro.startsWith('egg-')
  const a=care?action?.a:single?items.find(a=>a.laid===Number(macro.slice(4))):items.find(a=>a.stage===Number(macro))
  if(!a)return focus('nursery')
  const label=single?[t('Ei'),t('Larve'),t('Puppe')][a.stage]+' · '+t('vorgemerkt'):a===carrier?t('Trägt Brut'):care?[t('Prüft ein Ei'),action.feeding?t('Füttert eine Larve'):t('Pflegt eine Larve'),t('Prüft einen Kokon')][a.stage]:t(stages[a.stage])
  if(title.textContent!==label)title.textContent=label
  if(a===carrier && a.moving)target.copy(a.moving)
  else target.set(a.x+(care?(action.right?.55:-.52):.22),a.y+.15,a.z-.14)
  endDistance=(care?3.4:[2.55,3.8,4.6][a.stage])*Math.max(1,1.46/camera.aspect)
  endPitch=a.stage===0?.37:.29
  endYaw=care?-.12:.05
}
// A short tap on a visible brood item picks the projected centre closest
// to the pointer. Reject drags and all demonstration animals.
let tap
area.addEventListener('pointerdown',e=>{tap=[e.clientX,e.clientY]})
area.addEventListener('pointerup',e=>{
  if(!tap || preview || !state?.observations || focusKey!=='nursery' || e.target.closest('button') ||
    Math.hypot(e.clientX-tap[0],e.clientY-tap[1])>5)return
  const rect=area.getBoundingClientRect()
  let selected,best=22
  for(const item of brood?.items||[]){
    if(item.laid==null)continue
    const {x,y,z}=item.moving||item
    const p=new T.Vector3(x,y,z).project(camera)
    const d=Math.hypot(rect.left+(1+p.x)*rect.width/2-e.clientX,rect.top+(1-p.y)*rect.height/2-e.clientY)
    if(d<best && Math.abs(p.z)<1){selected=item;best=d}
  }
  if(selected)area.dispatchEvent(new CustomEvent('watch-egg',{detail:selected.laid}))
})
const gl=document.createElement('canvas')
const context=gl.getContext('webgl2',{antialias:false,alpha:false})
if(context) {
  renderer=new T.WebGLRenderer({canvas:gl,context,antialias:false})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  world.prepend(gl)
  resize()
  driver=habitat(scene)
  ray.layers.enable(1)
  frame=createFrame(renderer,scene,camera)
  new ResizeObserver(resize).observe(area)
  requestAnimationFrame(draw)
} else {
  world.innerHTML='<p>'+t(webglError)+'</p>'
  $('.tools').hidden=true
}
