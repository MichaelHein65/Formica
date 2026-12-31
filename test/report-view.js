import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {tmpdir} from 'node:os'
import {mkdtemp,rm} from 'node:fs/promises'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {prepareDemo} from '../demo.js'
const dir=await mkdtemp(tmpdir()+'/fm-report-'),file=dir+'/test.json',port='48975'
prepareDemo(file)
const server=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:port,HOST:'127.0.0.1',FORMICA_SAVE:file,FORMICA_DEMO:'1'}})
let browser
try{
  await once(server.stdout,'data')
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1440,height:940}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(15000)
  await page.goto('http://127.0.0.1:'+port)
  const click=q=>page.locator(q).first().click()
  await click('[data-tab=report]')
  await page.waitForSelector('.plot')
  assert.match(await page.textContent('#report'),/Erster Besuch/)
  assert.match(await page.textContent('#live'),/Testkolonie/)
  await page.selectOption('[data-report=center]',{index:1})
  assert.match(await page.textContent('#report'),/Je sechs Stunden/)
  await page.selectOption('[data-report="1"]','larvae')
  await page.locator('input[data-report=cursor]').press('ArrowLeft')
  await click('.reading')
  assert.match(await page.textContent('#sceneName'),/Eikammer/)
  if(process.env.CAPTURE){
    await page.evaluate(()=>window.scrollTo(0,0))
    await page.waitForTimeout(1500)
    await page.screenshot({path:process.env.CAPTURE+'/bericht.jpg',fullPage:true})
  }
  await click('.primary[data-egg]')
  await page.waitForFunction(()=>document.querySelector('#sceneName').textContent.includes('vorgemerkt'))
  await page.selectOption('[data-report=life]','w3')
  assert.match(await page.textContent('#report'),/Einzug/)
  await click('#report [data-ant="3"]')
  await page.waitForFunction(()=>document.querySelector('#observer').textContent.startsWith('Arbeiterin 3'))
  const download=page.waitForEvent('download')
  await click('[data-report=download]')
  assert.match((await download).suggestedFilename(),/\.json$/)
  await page.reload()
  await click('[data-tab=report]')
  await page.waitForSelector('.plot')
  assert.match(await page.textContent('#report'),/Letzter Besuch/)
  assert.match(await page.locator('[data-report=life] option:checked').innerText(),/★/)
  await click('[data-tab=care]')
  await click('[data-cmd=drop]')
  await page.waitForSelector('[data-cmd=drop]:disabled')
  await page.waitForFunction(()=>document.querySelector('#sceneName').textContent.includes('Zuckertropfen'))
  if(process.env.CAPTURE){
    await page.waitForTimeout(1400)
    await page.locator('#scene').screenshot({path:process.env.CAPTURE+'/moos.jpg'})
  }
  await click('[data-tab=report]')
  await page.waitForSelector('.plot')
  await click('#annual summary')
  assert.match(await page.textContent('#annual'),/Kalender .*Kolonieaufbau/)
  await click('#preview')
  await click('#growth')
  await click('[data-spot=spoil]')
  assert.match(await page.textContent('#sceneName'),/Aushub/)
  if(process.env.CAPTURE){
    await page.waitForTimeout(1300)
    await page.locator('#scene').screenshot({path:process.env.CAPTURE+'/aushub.jpg'})
  }
  await click('[data-tab=report]')
  await page.waitForSelector('.plot')
  await page.setViewportSize({width:390,height:844})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(errors,[])
  console.log('Bericht, Besuchsmarke, Lebenslauf, Zeitfenster, Kamera, Export, Moostropfen, Jahresvergleich, Aushub und mobile Breite bestanden.')
}finally{
  server.kill()
  await browser?.close()
  await rm(dir,{recursive:true,force:true})
}
