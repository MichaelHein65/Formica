import {found,advance,minute} from '../simulation.js'
const start=Date.UTC(2026,6,1)
for(const workers of [20,80,250]){
  const s=found(start)
  while(s.adults.length<workers)s.adults.push({...s.adults.at(-1)})
  s.workers=workers
  advance(s,start+120*minute)
  const samples=[]
  for(let i=0;i<12;i++){
    const t=performance.now()
    advance(s,s.time+60*minute)
    samples.push((performance.now()-t)/60)
  }
  samples.sort((a,b)=>a-b)
  console.log(workers,'Arbeiterinnen · ms/Simulationsminute',samples[6].toFixed(3),'Median,',samples[11].toFixed(3),'Maximum der 12 Stundenblöcke')
}
