import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {tmpdir} from 'node:os'
import {mkdtemp,rm} from 'node:fs/promises'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {prepareDemo} from '../demo.js'

const dir=await mkdtemp(tmpdir()+'/fm-language-'),file=dir+'/test.json',port='48976'
prepareDemo(file)
const server=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:port,HOST:'127.0.0.1',FORMICA_SAVE:file,FORMICA_DEMO:'1'}})
let browser
try {
  await once(server.stdout,'data')
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1440,height:940}})
  const errors=[],writes=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',req=>{if(req.method()==='POST')writes.push(req.url())})
  page.setDefaultTimeout(15000)
  const click=q=>page.locator(q).first().click()
  const lang=code=>page.selectOption('#language',code)
  const expectText=async(q,re)=>assert.match(await page.textContent(q),re)
  const ready=()=>page.waitForSelector('[data-tab=report]:visible')
  await page.goto('http://127.0.0.1:'+port)
  await ready()
  assert.equal(await page.inputValue('#language'),'de')
  await click('[data-tab=report]')
  await page.waitForSelector('.plot')
  await page.selectOption('[data-report=center]',{index:1})
  await page.selectOption('[data-report="1"]','larvae')
  await click('.reading')
  await lang('en')
  assert.equal(await page.getAttribute('html','lang'),'en')
  assert.equal(await page.getAttribute('#marker','title'),'View queen')
  await expectText('#sceneName',/Egg chamber/)
  await expectText('#live',/Demo colony/)
  assert.equal(await page.inputValue('[data-report="1"]'),'larvae')
  assert.notEqual(await page.inputValue('[data-report=center]'),'0')
  await click('.primary[data-egg]')
  await page.waitForSelector('#sceneName:text("bookmarked")')
  await lang('de')
  await page.waitForSelector('#sceneName:text("vorgemerkt")')
  await page.selectOption('[data-report=life]','w3')
  await click('#report [data-ant="3"]')
  await lang('en')
  await page.waitForSelector('#observer:text("Worker 3")')
  assert.equal(await page.inputValue('[data-report=life]'),'w3')
  for(const area of ['home','care','modules','log','report']){
    await click('[data-tab="'+area+'"]')
    if(area==='report')await page.waitForSelector('.plot')
    const content=await page.textContent('#panel')
    assert.doesNotMatch(content,/undefined|NaN|[äöüß]|Futter|Brut|Kammer|Arbeiterin|Tagebuch|Wasser|Pflege|Bericht|Feuchte/)
    if(area==='care')await expectText('[data-cmd=drop]',/Offer a drop/)
    if(process.env.CAPTURE){
      await page.evaluate(()=>window.scrollTo(0,0))
      await page.screenshot({path:process.env.CAPTURE+'/'+area+'.jpg'})
    }
  }
  await click('#preview')
  await click('#growth')
  await lang('de')
  await expectText('#panel',/250 Arbeiterinnen/)
  await lang('en')
  await expectText('#panel',/Sample habitat/)
  await page.reload()
  await ready()
  assert.equal(await page.inputValue('#language'),'en')
  await expectText('#panel',/Black garden ant/)
  for(const width of [1024,768,390,320]){
    await page.setViewportSize({width,height:844})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow at '+width)
    if(process.env.CAPTURE)await page.screenshot({path:process.env.CAPTURE+'/'+width+'.jpg'})
  }
  await lang('de')
  await page.reload()
  await ready()
  await expectText('#panel',/Schwarze Wegameise/)
  assert.deepEqual(errors,[])
  assert.deepEqual(writes,[])
  console.log('Sprachwechsel, Bericht, Kamera, Vorschau, mobile Breite und gespeicherte Auswahl bestanden.')
}finally{
  server.kill()
  await browser?.close()
  await rm(dir,{recursive:true,force:true})
}
