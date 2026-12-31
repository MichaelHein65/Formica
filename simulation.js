import {dropCapacity} from './web/sources.js'
import {sample,event,seasonChange} from './observations.js'
import {initYear,stepYear,seasonStatus,yearAt,temperature} from './seasons.js'
import {chamberClimate,mistNest} from './climate.js'
export {temperature}
import {initModules,localClimate,changeModule,reservations} from './modules.js'
import {moduleActions} from './web/modules.js'
import { initLife, stepLife, lifeStatus } from './behaviour.js'
import { initBiology, develop, dailyRate } from './biology.js'
import { forecast, measure, nestStock, waterRate, dryingRate } from './forecast.js'
import { initFood, distribute, foodStatus } from './nutrition.js'
// Fixed one-minute steps. All rates are game parameters, not husbandry advice.
export const minute = 60_000
export const day = 1440 * minute

export function found(now) {
  const state = {
    start: now, time: now, moisture: 68, water: 40, food: 35, health: 100,
    brood: [], adults: [{born: now, count:20}], workers: 20, established: true,
    routeStart:now, reserve:65, trips:0, lastDelivery:null, journal: []
  }
  initYear(state,true)
  initModules(state)
  initBiology(state)
  initFood(state)
  record(state, 'Eine Königin und 20 Arbeiterinnen haben das Nest bezogen.')
  return state
}

// Upgrade existing saves only once, keeping the previous simulation timestamp.
export function upgrade(s) {
  initModules(s)
  if (s.routeStart != null) {
    initBiology(s)
    initFood(s)
    return
  }
  s.routeStart=s.time
  s.reserve=65
  s.trips=0
  s.lastDelivery=null
  if (s.health && !s.established && !s.workers) {
    s.established=true
    s.workers=20
    s.adults.push({born:s.time,count:20})
    if(!s.food) s.food=35
    record(s, '20 Arbeiterinnen sind eingezogen. Eine Startportion Futter liegt in der Wiesenarena.')
  }
  initBiology(s)
  initFood(s)
}

function record(s, message) {
  s.journal.unshift({ at: s.time, message })
  s.journal.length = Math.min(120, s.journal.length)
}

export function care(s, action) {
  if (!s.health) throw Error('Diese Kolonie ist erloschen.')
  initModules(s)
  if(moduleActions.includes(action))return changeModule(s,action,record)
  if (action === 'mist' && s.moisture <= 75) {
    event(s,'mist',{before:s.moisture})
    mistNest(s)
    s.modules.forest.moisture=s.moisture
    record(s, 'Die Nestzone wurde befeuchtet.')
  } else if (action === 'water' && s.water < 95) {
    event(s,'water',{before:s.water})
    s.water = 100
    record(s, 'Die Tränke wurde aufgefüllt.')
  } else if (action==='drop' && s.established && !s.drop) {
    s.drop=dropCapacity
    if(s.life)s.life.dropFound=false
    event(s,'drop')
    record(s,'Ein Zuckertropfen liegt am Moospolster in der Wiesenarena.')
  } else if (action === 'feed' && s.established && s.food < 80) {
    event(s,'feed',{before:s.food})
    s.food = 100
    if(s.life)s.life.found=false
    record(s, 'Frische Nahrung liegt in der Wiesenarena bereit.')
  } else throw Error('Diese Pflegemaßnahme ist gerade nicht verfügbar.')
}

export function advance(s, until) {
  initModules(s)
  initYear(s)
  initLife(s)
  sample(s)
  const steps = Math.floor((until - s.time) / minute)
  for (let i = 0; i < steps && s.health > 0; i++) {
    s.time += minute
    const year=stepYear(s,record)
    seasonChange(s,year)
    const heat=temperature(s.time,year)
    const previous = s.moisture, water = s.water, food = s.food, drop=s.drop||0, stock = nestStock(s)
    s.moisture = Math.max(0, previous - dryingRate(heat) / 1440)
    localClimate(s,previous-s.moisture)
    if (previous >= 52 && s.moisture < 52) record(s, 'Die Nestfeuchte ist unter 52 % gesunken.')
    s.water = Math.max(0, s.water - waterRate(s.workers)*year.water / 1440)
    distribute(s,record,year)
    measure(s, previous, water, food, stock,drop)
    const drought = s.moisture < 38
    const thirsty = s.established && !s.water
    const hungry = !s.reserve || s.supply.deficit>=720
    const damage = (drought ? 22 : 0) + (thirsty ? 20 : 0) + (hungry ? 8 : 0)
    s.health = Math.max(0, Math.min(100, s.health + (damage ? -damage : 6) / 1440))
    if (s.health === 0) {
      record(s, 'Die Kolonie ist erloschen. ' + (drought ? 'Das Nest war zu trocken.' :
        thirsty ? 'Die Wasserversorgung fiel aus.' : 'Es fehlte Nahrung.'))
      sample(s,year,water)
      break
    }
    const rooms=s.brood.length && !year.resting?chamberClimate(s,year):null
    develop(s, rooms, damage>0, record,year)
    stepLife(s,record,rooms,year)
    sample(s,year,water)
  }
}

export function status(s, now) {
  if (!s) return { ...status(found(now), now), started: false, journal: [], forecast:null }
  const stages = [0, 0, 0]
  for (const batch of s.brood) stages[batch.stage] += batch.count
  const year=yearAt(s),temp=temperature(s.time,year)
  const { cycle, brood, adults, seed, eggBudget, supply, usage, life, mistTimes, ...publicState } = s
  return { ...publicState, season:seasonStatus(s,year), chambers:chamberClimate(s,year), reservations:reservations(s), ...lifeStatus(s), ...foodStatus(s), forecast:s.health ? forecast(s) : null, started: true, now, stages, temp,
    durations: stages.map((_,j)=>year.resting || j===1 && year.growth<1?null:1/dailyRate(j,temp)),
    day: 1 + Math.floor((s.time - s.start) / day) }
}
