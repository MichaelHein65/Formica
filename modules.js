import {galleries, digWork, inHeath, heathKeys} from './web/modules.js'
import {elapsed} from './web/routes.js'

export function initModules(s){
  if(!s.modules)s.modules={forest:{moisture:s.moisture,lowerNursery:0,lowerVault:0},
    meadow:{moisture:51,connected:true},heath:{moisture:42,connected:false,draining:false}}
  s.modules.forest.moisture=s.moisture
}
export function localClimate(s,drying){
  const {forest,meadow,heath}=s.modules
  forest.moisture=s.moisture
  meadow.moisture=Math.max(0,meadow.moisture-drying*.82)
  if(heath.connected)heath.moisture=Math.max(0,heath.moisture-drying*1.14)
}
// A route reservation lasts through the return, even when the scout has not
// yet started. The server rechecks it inside the same update as disconnection.
export function reservations(s){
  return s.adults.filter(a=>a.ant?.task?.path.some(inHeath)).length
}
export function changeModule(s,action,record){
  const {heath,meadow}=s.modules
  if(action==='attach' && !heath.connected){
    heath.connected=true
    if(s.life){
      s.life.novel=elapsed(s,s.time)+1800
      for(const k of heathKeys)delete s.life.visits[k]
    }
    record(s,'Die Heidearena ist über zwei Rampen und eine Röhre angeschlossen.')
  }else if(action==='drain' && heath.connected && !heath.draining){
    heath.draining=true
    record(s,'Heidearena wird geräumt. Die Arbeiterinnen beenden ihre Ausflüge.')
  }else if(action==='resume' && heath.connected && heath.draining){
    heath.draining=false
    record(s,'Die Heidearena ist wieder für neue Ausflüge geöffnet.')
  }else if(action==='detach' && heath.connected){
    if(reservations(s))throw Error('Übergang belegt. Warte die Rückkehr der Arbeiterinnen ab.')
    heath.connected=false
    heath.draining=false
    record(s,'Die leere Heidearena wurde abgekoppelt.')
  }else if(action==='meadowMist' && meadow.moisture<=75){
    meadow.moisture+=8
    record(s,'Der Boden der Wiesenarena wurde befeuchtet.')
  }else if(action==='heathMist' && heath.connected && heath.moisture<=75){
    heath.moisture+=8
    record(s,'Der Boden der Heidearena wurde befeuchtet.')
  }else throw Error('Diese Änderung ist gerade nicht möglich.')
}
export function excavation(s){
  if(s.moisture<48 || s.moisture>80 || s.health<65 || s.water<=0)return
  const n=s.brood.reduce((total,b)=>total+b.count,0)
  return galleries.find(g=>(s.workers>=g.workers || n>=g.brood) && s.modules.forest[g.chamber]<g.points.length*digWork)
}
export function finishDig(s,m,record){
  const g=galleries.find(g=>g.chamber===m.gallery)
  if(!g)return
  const forest=s.modules.forest
  const progress=++forest[g.chamber]
  if(progress===1)record(s,'Arbeiterinnen beginnen einen Gang am Beobachtungsfenster.')
  if(progress===g.points.length*digWork)record(s,'Eine neue Kammer am Beobachtungsfenster ist erschlossen.')
}
