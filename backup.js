import {copyArchive} from './archive.js'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { atomicWrite, daily, decode, encode, restore } from './storage.js'

const file = resolve(process.env.FORMICA_SAVE || 'data/kolonie.json')
const [mode, selected] = process.argv.slice(2)
if (mode === 'daily') {
  const target=daily(file)
  console.log('Sicherung geprüft',target)
  if(!copyArchive(file,target))console.warn('Kein passendes Messarchiv verfügbar.')
} else if (mode === 'verify' && selected) {
  const state = decode(readFileSync(selected,'utf8'))
  console.log('Geprüft', selected, new Date(state.time).toISOString(), state.workers, 'Arbeiterinnen')
} else if (mode === 'restore' && selected || mode === 'seal') {
  if (execFileSync('systemctl',['show','formica.service','-p','ActiveState','--value'],{encoding:'utf8'}).trim() !== 'inactive')
    throw Error('Dienst vor der Wiederherstellung anhalten.')
  if (mode === 'seal') {
    atomicWrite(file, encode(decode(readFileSync(file,'utf8'),true)))
  } else {
    const state = restore(file,resolve(selected))
    if(!copyArchive(resolve(selected),file))console.warn('Kein passendes Messarchiv verfügbar.')
    console.log('Wiederhergestellt', new Date(state.time).toISOString())
  }
} else throw Error('Aufruf im Pi-Projektordner mit daily, verify DATEI oder restore DATEI')
