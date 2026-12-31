import { crossing } from './routes.js'

// Shared by the window geometry, walking graph and saved module states.
export const tanks={
  forest:{label:'Waldterrarium',left:-52,right:7},
  meadow:{label:'Wiesenarena',left:19,right:52},
  heath:{label:'Heidearena',left:64,right:97}
}
export const bridges={
  meadow:{from:'forest',nodes:['ramp','bridge','across','meadow'],points:crossing},
  heath:{from:'meadow',nodes:['east','eastPort','heathPort','heath'],points:[[43,0,10.5],[52,4,10.5],[64,4,10.5],[74,0,10.5]]}
}
export const heathSites={heath:[74,0,10.5],sand:[78,0,8],lichen:[83,0,5],heather:[91,0,5],
  heathGlass:[95,0,11],heathCorner:[66,0,12.5],heathRim:[84,0,12.5]}
export const heathKeys=Object.keys(heathSites)
export const inHeath=k=>k==='eastPort'||k==='heathPort'||Object.hasOwn(heathSites,k)
export const moduleActions=['attach','drain','resume','detach','meadowMist','heathMist']
export const galleries=[
  {from:'warm',chamber:'lowerNursery',workers:60,brood:40,
    points:[[-19.45,-9.3],[-18.95,-10.1],[-18.8,-11],[-19.3,-11.9],[-20.2,-12.4],[-21.2,-12.65]]},
  {from:'dry',chamber:'lowerVault',workers:150,brood:80,
    points:[[-15.6,-10.35],[-15,-11.1],[-14.4,-12],[-13.55,-12.5],[-12.6,-12.75],[-11.6,-12.8]]}
]
for(const g of galleries)g.nodes=[g.from,...g.points.map((_,i)=>i===g.points.length-1?g.chamber:g.chamber+i)]
export const digWork=24
export const complete=(s,g)=>s.modules?.forest[g.chamber]===g.points.length*digWork
export const permits=(s,k)=>{
  if(inHeath(k))return !!s.modules?.heath.connected
  if(k.startsWith('lower') && k!=='lower'){
    const g=galleries.find(g=>k.startsWith(g.chamber))
    return !!g && g.nodes.indexOf(k)<=Math.floor((s.modules?.forest[g.chamber]||0)/digWork)
  }
  return true
}

// A fan of soil at the mouth grows only on completed gallery segments.
export const dugSegments=s=>galleries.reduce((n,g)=>n+Math.floor((s.modules?.forest[g.chamber]||0)/digWork),0)
