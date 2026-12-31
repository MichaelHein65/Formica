// Offline calculation only. No server, network, or save writes.
import { readFileSync } from 'node:fs'
import { decode } from '../storage.js'
import { advance, care, day, found, status } from '../simulation.js'

const file=process.argv[2]
const s=file?decode(readFileSync(file,'utf8')):found(Date.UTC(2026,11,31,9))
const date=t=>new Date(t+3600000).toISOString().slice(0,10)
const year=Number(date(s.time).slice(0,4))+1
const counts={feed:0,water:0,mist:0}
const seen=new Set()
function row(){
  const view=status(s,s.time)
  const {lowerNursery,lowerVault}=s.modules.forest
  console.log([date(s.time),view.season.label,Number(view.season.resting),s.workers,...view.stages,Math.round(s.health),Math.round(view.season.reserves),lowerNursery,lowerVault,...Object.values(counts)].join(','))
}
console.log('Datum,Phase,Ruhe,Arbeiterinnen,Eier,Larven,Puppen,Gesundheit,Reserven,Grabgang1,Grabgang2,Futter,Wasser,Nest')
row()
while(s.health>0 && date(s.time)<year+'-12-31'){
  for(const [action,value,min] of [['feed',s.food,45],['water',s.water,40],['mist',s.moisture,62]]){
    if(value<min){care(s,action);counts[action]++}
  }
  advance(s,s.time+day/4)
  const d=date(s.time)
  if(!s.health || (!seen.has(d) && +d.slice(0,4)===year && new Date(s.time+day+3600000).getUTCDate()===1)){
    row()
    seen.add(d)
  }
}
