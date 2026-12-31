import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {galleries,digWork} from '../web/modules.js'
import {advance,found,status} from '../simulation.js'
const dir=mkdtempSync(join(tmpdir(),'formica-bench-'))
const server=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'48974',FORMICA_SAVE:dir+'/bench.json'}})
let browser
try{
  await once(server.stdout,'data')
  browser=await chromium.launch({channel:'chrome'})
  const page=await browser.newPage({viewport:{width:1920,height:1080}})
  page.on('pageerror',err=>console.error(err))
  page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
  await page.route('**/bench',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0;overflow:hidden"></body>'}))
  await page.goto('http://127.0.0.1:48974/bench')
  console.log(await page.evaluate(async()=>{
    const T=await import('./three.module.js'),{habitat}=await import('./habitat.js')
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,16/9,.04,500)
    const gl=document.createElement('canvas'),context=gl.getContext('webgl2',{antialias:false,alpha:false})
    const renderer=new T.WebGLRenderer({canvas:gl,context,antialias:false})
    renderer.setSize(1920,1080)
    Object.assign(renderer.shadowMap,{enabled:true,type:T.PCFSoftShadowMap,autoUpdate:false,needsUpdate:true})
    document.body.append(gl)
    const driver=habitat(scene)
    const {createFrame}=await import('./render.js')
    const frame=createFrame(renderer,scene,camera)
    window.measure=async s=>{
      const extended=s.modules?.heath.connected
      const center=extended?22.5:0
      camera.position.setFromSphericalCoords(extended?302*9/16:143,Math.PI/2-.205,.01)
      camera.position.x+=center
      camera.lookAt(center,0,0)
      camera.updateMatrixWorld()
      const intervals=[]
      let then,draws=0,triangles=0
      for(let i=0;i<110;i++){
        const now=await new Promise(requestAnimationFrame)
        if(i>=20){intervals.push(now-then);draws+=renderer.info.render.calls;triangles+=renderer.info.render.triangles}
        then=now
        driver(s,s.now+now,camera,1080)
        frame()
      }
      const avg=intervals.reduce((x,y)=>x+y)/intervals.length
      intervals.sort((a,b)=>a-b)
      return {ms:+avg.toFixed(2),p95:+intervals[Math.floor(.95*intervals.length)].toFixed(1),fps:+(1000/avg).toFixed(1),draws:Math.round(draws/90),triangles:Math.round(triangles/90)}
    }
    return context.getParameter(context.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  }))
  for(const n of [20,80,250,'preview','expanded']){
    const s=found(Date.UTC(2026,6,1))
    s.workers=n==='preview'?80:n==='expanded'?250:n
    while(s.adults.length<s.workers)s.adults.push({...s.adults.at(-1)})
    advance(s,s.start+180000)
    const state=status(s,s.time)
    if(typeof n==='string'){
      Object.assign(state,{preview:true,ants:null,runs:undefined,activity:null,broodSites:null,food:100,water:92})
      if(n==='preview')delete state.modules
      else{
        state.modules.heath.connected=true
        for(const g of galleries)state.modules.forest[g.chamber]=g.points.length*digWork
      }
    }
    console.log(n,JSON.stringify(await page.evaluate(s=>window.measure(s),state)))
  }
  await page.close()
}finally{
  server.kill()
  rmSync(dir,{recursive:true,force:true})
  await browser?.close()
}
