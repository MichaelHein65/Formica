import { checkBrood } from './brood.js'
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { mkdtemp, rm } from 'node:fs/promises'
import { once } from 'node:events'
import assert from 'node:assert/strict'
const dir=await mkdtemp(tmpdir()+'/formica-')
const url='http://127.0.0.1:48973'
const launch=async()=>{
  const server=spawn(process.execPath,['server.js'],{
    env:{...process.env,PORT:'48973',HOST:'127.0.0.1',FORMICA_SAVE:dir+'/test.json'}
  })
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Serverstart fehlgeschlagen')})])
  return server
}
let server=await launch(), browser
const errors=[]
try {
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1366,height:840}})
  page.setDefaultTimeout(15000)
  page.setDefaultNavigationTimeout(45000)
  page.on('pageerror',err=>errors.push(err))
  page.on('console',m=>{if(m.type()==='error' && /shader|webgl/i.test(m.text()))errors.push(m.text())})
  await page.goto(url)
  const click=selector=>page.locator(selector).click()
  const capture=async name=>{
    if(!process.env.CAPTURE) return
    await page.waitForTimeout(500)
    await page.screenshot({path:process.env.CAPTURE+'/'+name+'.jpg',quality:92,fullPage:true})
  }
  // Count pale brood pixels in the middle of the nursery, excluding the HUD.
  // Checking the reported count alone would miss a culled InstancedMesh.
  const nurseryPixels=async()=>{
    await page.waitForTimeout(1100)
    const png=await page.locator('#scene').screenshot()
    return page.evaluate(async url=>{
      const image=new Image()
      image.src=url
      await image.decode()
      const ctx=document.createElement('canvas').getContext('2d')
      ctx.drawImage(image,0,0,300,150)
      const {data}=ctx.getImageData(85,44,130,80)
      let light=0
      for(let i=0;i<data.length;i+=4){
        if(data[i]>205 && data[i+1]>165 && data[i+2]>100)light++
      }
      return light
    },'data:image/png;base64,'+png.toString('base64'))
  }
  await page.waitForSelector('[data-cmd=start]')
  await capture('wald')
  await click('#supply summary')
  assert.match(await page.textContent('#supply'),/Fütterungen der Königin/)
  assert.match(await page.textContent('.rows'),/Zuckervorrat/)
  await capture('versorgung')
  await click('#supply summary')
  await click('#timing summary')
  assert.match(await page.textContent('#timing'),/24 Stunden/)
  await click('#timing summary')
  await click('#marker')
  await page.waitForSelector('.world canvas')
  await capture('nest')
  await page.waitForTimeout(500)
  assert.match(await page.textContent('.rows'),/Arbeiterinnen20/)
  assert.equal(await page.locator('.world').evaluate(el=>getComputedStyle(el).transform),'none')
  await click('[data-view=tube]')
  await capture('anlage')
  await page.waitForTimeout(500)
  const original=await page.textContent('#scale')
  await click('#plus')
  await page.waitForTimeout(500)
  assert.notEqual(await page.textContent('#scale'),original)
  await click('#orbit')
  const box=await page.locator('#scene').boundingBox()
  await page.mouse.move(box.x+400,box.y+232)
  await page.mouse.down()
  await page.mouse.move(box.x+470,box.y+282,{steps:5})
  await page.mouse.up()
  assert.equal(await page.textContent('#sceneName'),'Freie Kamera')
  await click('[data-view=nursery]')
  const empty=await nurseryPixels()
  assert.equal(await page.locator('#broodViews button:disabled').count(),4)
  await checkBrood(page)
  await click('#preview')
  await click('[data-spot=nursery]')
  assert.ok(await nurseryPixels()>empty+50,'Brut fehlt in der Nahansicht')
  await click('#plus')
  assert.ok(await nurseryPixels()>empty+50,'Brut verschwindet beim Zoomen')
  await capture('brutkammer')
  await click('[data-spot=nursery]')
  for(const [stage,label] of [['0','Eier'],['1','Larven'],['2','Puppen'],['care','Füttert eine Larve']]){
    await click('[data-stage="'+stage+'"]')
    assert.ok(await nurseryPixels()>empty+50,'Brut fehlt in der Makroansicht '+label)
    assert.equal(await page.textContent('#sceneName'),label)
  }
  await capture('brutpflege')
  await page.mouse.move(box.x+400,box.y+232)
  await page.mouse.down()
  await page.mouse.move(box.x+448,box.y+212,{steps:4})
  await page.mouse.up()
  assert.ok(await nurseryPixels()>empty+50,'Brut fehlt nach Drehen der Kamera')
  await click('#growth')
  await page.waitForSelector('[data-spot=heath]')
  assert.match(await page.textContent('#panel'),/250 Arbeiterinnen/)
  await click('[data-spot=galleries]')
  await capture('ausbau')
  await click('[data-spot=nursery]')
  await click('[data-stage=care]')
  assert.ok(await nurseryPixels()>empty+50,'Brutpflege nach dem Ausbau nicht sichtbar')
  await click('#growth')
  for(const name of ['feed','tube'])await click('[data-spot='+name+']')
  await click('[data-cmd=home]')
  await click('#follow')
  await page.waitForTimeout(500)
  assert.match(await page.textContent('#sceneName'),/Sammlerin/)
  await capture('folge')
  await click('[data-view=wald]')
  await click('[data-cmd=start]')
  await page.waitForSelector('[data-cmd=care]')
  await click('#season summary')
  assert.match(await page.textContent('#season'),/Körperreserve/)
  assert.match(await page.textContent('#season summary'),/min Licht/)
  if((await page.textContent('#season summary')).includes('Winterruhe')){
    assert.match(await page.textContent('#timing'),/Ruht/)
    assert.equal(await page.locator('#activity .roster button').count(),20)
    assert.match(await page.textContent('#activity'),/0 von 20/)
  }
  await click('#season summary')
  await click('#modules')
  await click('[data-cmd=attach]')
  await page.waitForSelector('[data-cmd=heathMist]')
  await click('[data-spot=eastTube]')
  assert.equal(await page.textContent('#sceneName'),'Heideübergang')
  await click('[data-cmd=heathMist]')
  await page.waitForFunction(()=>document.querySelector('#panel').textContent.includes('50,0 %'))
  await click('[data-cmd=detach]')
  await page.waitForSelector('[data-cmd=attach]')
  await click('[data-cmd=home]')
  await click('#scout')
  await page.waitForFunction(()=>document.querySelector('#observer').textContent.length>0)
  assert.match(await page.textContent('#observer'),/Erkundungsneigung/)
  await click('#trails')
  await page.waitForSelector('#trail-note:visible')
  await click('#climate summary')
  assert.equal(await page.locator('[data-room]').count(),6)
  assert.equal(await page.locator('[data-room=lowerNursery]').count(),0)
  await click('[data-room=eggRoom]')
  assert.match(await page.textContent('#sceneName'),/^Eikammer · \d+,\d °C · \d+,\d %$/)
  await capture('klima')
  await click('#climate summary')
  await click('#activity summary')
  assert.equal(await page.locator('.roster button').count(),20)
  await click('[data-ant="3"]')
  await page.waitForFunction(()=>document.querySelector('#observer').textContent.startsWith('Arbeiterin 3 ·'))
  await click('[data-view=wald]')
  await click('[data-cmd=care]')
  assert.match(await page.textContent('#connection'),/Zuletzt bestätigt/)
  assert.equal(await page.locator('.resource').count(),3)
  await click('#consumption summary')
  assert.match(await page.innerText('#consumption'),/Pkt.\/Tag/)
  await click('#consumption summary')
  await click('.resource [data-spot=water]')
  assert.equal(await page.textContent('#sceneName'),'Tränke')
  await click('.resource [data-spot=mist]')
  assert.equal(await page.textContent('#sceneName'),'Nestzone')
  await click('.resource [data-spot=feed]')
  assert.equal(await page.textContent('#sceneName'),'Futterstelle')
  const reconnect=async()=>{
    await page.waitForSelector('#live.fault')
    assert.ok(await page.locator('[data-cmd=feed]').isDisabled())
    assert.match(await page.textContent('#connection'),/Pflege gesperrt/)
    await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
    await page.waitForSelector('#live:not(.fault)')
  }
  // Response lost after commit. Refresh reconciles it from the stored receipt.
  await page.route('**/api/mist',async route=>{
    await route.fetch()
    await route.abort()
  },{times:1})
  await click('[data-cmd=mist]')
  await reconnect()
  assert.equal(await page.evaluate(()=>localStorage.getItem('formica.pending.mist')),null)
  await page.waitForSelector('[data-cmd=mist]:disabled')
  // Lost before commit. No automatic replay, same ID on manual retry.
  let id
  await page.route('**/api/water',async route=>{
    id=route.request().headers()['x-formica-id']
    await route.abort()
  },{times:1})
  await click('[data-cmd=water]')
  await reconnect()
  assert.equal(await page.evaluate(()=>localStorage.getItem('formica.pending.water')),id)
  const retry=page.waitForRequest('**/api/water')
  await click('[data-cmd=water]')
  assert.equal((await retry).headers()['x-formica-id'],id)
  await page.waitForSelector('[data-cmd=water]:disabled')
  // Buttons are also disabled during a pending write. Wait for the
  // committed value and receipt before inspecting the journal.
  const fed=page.waitForResponse('**/api/feed')
  await click('[data-cmd=feed]')
  assert.equal((await fed).status(),200)
  await page.waitForFunction(()=>!localStorage.getItem('formica.pending.feed') &&
    document.querySelector('[data-cmd=feed]')?.disabled)
  await page.waitForSelector('[data-cmd=feed]:disabled')
  await capture('pflege')
  await click('[data-tab=log]')
  const log=await page.locator('.entries section p').allTextContents()
  for(const entry of ['Nest bezogen','Heidearena ist über','Boden der Heidearena','Heidearena wurde abgekoppelt',
    'Nestzone wurde befeuchtet','Tränke wurde aufgefüllt','Frische Nahrung']){
    assert.equal(log.filter(message=>message.includes(entry)).length,1,entry)
  }
  server.kill()
  await once(server,'exit')
  server=await launch()
  await page.reload()
  await page.waitForSelector('[data-cmd=care]')
  assert.match(await page.textContent('.metrics'),/76,0/)
  await page.setViewportSize({width:390,height:844})
  await click('#climate summary')
  await click('[data-room=pupae]')
  assert.match(await page.textContent('#sceneName'),/^Puppenkammer · /)
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await capture('mobil')
  await page.route('**/api/state',async route=>{
    const response=await route.fetch()
    const sample=await response.json()
    sample.water=0
    sample.forecast.alerts=[{level:3,spot:'water',title:'Tränke leer',text:'Fülle die Tränke auf.'}]
    sample.forecast.water.due=sample.forecast.water.critical=[0,0]
    await route.fulfill({response,json:sample})
  })
  await page.reload()
  await page.waitForSelector('[data-cmd=care]')
  await click('[data-cmd=care]')
  await click('.care-hint.level-3 [data-spot=water]')
  assert.equal(await page.textContent('#sceneName'),'Tränke')
  await capture('warning')
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(errors,[])
  console.log('Browserprüfung mit isoliertem Spielstand bestanden')
} finally {
  server.kill()
  await browser?.close()
  await rm(dir,{recursive:true,force:true})
}
