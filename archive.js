import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {atomicWrite} from './storage.js'
import {model} from './observations.js'

// Bind the sidecar to the exact committed save, including same-minute care.
const hash=raw=>createHash('sha256').update(raw).digest('hex')
export function readArchive(file,disk){
  if(!existsSync(file))return
  try{
    const {save,data}=JSON.parse(gunzipSync(readFileSync(file)))
    if(data.model===model && save===hash(disk) && data.samples?.length &&
       ['samples','days','events','winters'].every(k=>Array.isArray(data[k])) &&
       data.workers && data.pending && data.lives && data.until===JSON.parse(disk).time)return data
    console.warn('Archiv passt nicht zum Spielstand. Neue Messreihe beginnt.')
  }catch{console.warn('Archiv nicht lesbar. Neue Messreihe beginnt.')}
}
export function writeArchive(file,disk,data){
  try{
    atomicWrite(file,gzipSync(JSON.stringify({save:hash(disk),data}),{level:1}))
    return true
  }catch(error){
    console.error('Beobachtungen konnten nicht gesichert werden.',error)
    return false
  }
}

// Keep matching sidecars alongside daily Pi backups. A concurrent minute
// can make a pair inconsistent, in which case only the verified save is kept.
export function copyArchive(source,target){
  const disk=readFileSync(target,'utf8')
  const data=readArchive(source+'.observations.gz',disk)
  return !!data && writeArchive(target+'.observations.gz',disk,data)
}
