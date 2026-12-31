import {found,advance,status} from '../simulation.js'
import assert from 'node:assert/strict'

// Sample the actual instance matrices during pickup and release. A correct
// server count alone would miss a duplicate on the floor or in the mandibles.
export async function checkBrood(page){
  const start=Date.UTC(2026,6,1)
  const colony=found(start)
  colony.brood.push({count:1,stage:0,progress:.1,factor:1,laid:start})
  advance(colony,start)
  const result=await page.evaluate(async s=>{
    const T=await import('./three.module.js')
    const {habitat}=await import('./habitat.js')
    const scene=new T.Scene(),render=habitat(scene)
    const ant=s.ants.find(a=>a.task?.job==='sort')
    const {take,drop}=ant.task
    const frames=[]
    for(const t of [take-.001,take+.001,(take+drop)/2,drop-.001,drop+.001,drop+.01]){
      const brood=render(s,s.routeStart+t*1000)
      const shells=scene.children.filter(m=>m.geometry?.attributes.nearA && m.count)
      const matrix=new T.Matrix4()
      shells[0].getMatrixAt(0,matrix)
      frames.push({count:shells.reduce((sum,m)=>sum+m.count,0),x:matrix.elements[12],
        carried:!!brood.carrier,length:new T.Vector3().setFromMatrixScale(matrix).x})
    }
    const checks=[]
    for(const [stage,fed] of [[0,true],[1,false],[1,true],[2,true]]){
      const site=s.broodSites[0]
      site.stage=stage
      site.place=['eggRoom','larvae','pupae'][stage]
      s.larvaeFed=fed
      ant.task={job:'care',goal:0,reach:0,start:0,end:22,speed:5,path:[site.place],wait:{0:22},egg:site.laid}
      const b=render(s,s.routeStart+4500)
      const item=b.items[0]
      checks.push({stage:b.action.a.stage,feeding:b.action.feeding,offset:(item.y-item.bed)/item.r})
    }
    const idle=render(s,s.routeStart+25000).action
    const sample={...s,preview:true,ants:null,runs:undefined,workers:80}
    const {schedule}=await import('./routes.js')
    const {cycle,leave,origin}=schedule(1)
    const returning=(leave+1-origin+cycle)%cycle
    const preview=render(sample,s.routeStart+returning*1000)
    const previewFeeds=preview.action?.feeding
    const {galleries,digWork}=await import('./modules.js')
    for(const g of galleries)s.modules.forest[g.chamber]=g.points.length*digWork
    const expanded=render({...sample,modules:s.modules,workers:250},s.now)
    const previewLayers=expanded.items.every(a=>a.stage===1?a.bed> -11:a.bed< -11.5)
    const bodies=scene.children.filter(m=>m.isInstancedMesh && m.material.color.getHex()===0x211715)
    const workers=bodies.reduce((sum,m)=>sum+m.count,0)/4
    const broodSites=['eggRoom','larvae','pupae','lowerNursery','lowerVault'].flatMap((place,i)=>
      Array.from({length:24},(_,j)=>({place,stage:[0,1,2,1,2][i],progress:.93,count:1,laid:100*i+j+1})))
    const mixed=render({...s,broodSites},s.now)
    const heights={}
    for(const item of mixed.items){
      const ext=heights[item.place]||=[Infinity,-Infinity]
      ext[0]=Math.min(ext[0],item.bed)
      ext[1]=Math.max(ext[1],item.y+item.r)
    }
    const total=scene.children.filter(m=>m.geometry?.attributes.nearA).reduce((n,m)=>n+m.count,0)
    // Compare points inside the four rendered body segments with the front
    // soil triangles. This catches buried workers even if the counts match.
    const {edges,sites,homeCount}=await import('./trails.js')
    const soil=scene.children.find(m=>m.userData.work)
    const {parameters:{width,height,widthSegments:n,heightSegments:h},attributes:{position:p}}=soil.geometry
    function buried(x,y,z){
      if(y>=0)return false
      const u=(x-soil.position.x+width/2)*n/width,v=-y*h/height
      const col=Math.floor(u),row=Math.floor(v),a=u-col,b=v-row
      const i=col+row*(n+1),j=i+n+1
      const depth=a+b<1?p.getZ(i)*(1-a-b)+p.getZ(i+1)*a+p.getZ(j)*b:
        p.getZ(i+1)*(1-b)+p.getZ(j)*(1-a)+p.getZ(j+1)*(a+b-1)
      return !(z>=soil.position.z+depth)
    }
    const body=bodies[0],matrix=new T.Matrix4(),point=new T.Vector3()
    const probes=[[0,0,0],[-.8,0,0],[.8,0,0],[0,-.8,0],[0,.8,0],[0,0,-.8]]
    function check(ants){
      render({...s,ants,workers:ants.length,broodSites:[{...s.broodSites[0],stage:0,place:'eggRoom'}]},s.routeStart+100000)
      if(body.count!==4*ants.length)throw Error('Arbeiterin fehlt')
      for(let i=0;i<body.count;i++){
        body.getMatrixAt(i,matrix)
        for(const probe of probes){
          point.set(...probe).applyMatrix4(matrix)
          if(buried(point.x,point.y,point.z)){
            const a=ants[Math.floor(i/4)]
            throw Error('Im Sand bei '+(a.task?.path.join(' → ')||a.home)+' · '+point.toArray())
          }
        }
      }
    }
    check(Array.from({length:homeCount},(_,i)=>({id:i+1,home:'h'+i})))
    const paths=Object.values(edges).filter(e=>Math.min(sites[e.a][1],sites[e.b][1])<0)
    // Largest scale, lane nearest the back wall. Include both directions.
    for(const reverse of [false,true])for(let step=0;step<=16;step++){
      check(paths.map(({a,b,length})=>({id:3,home:a,task:{job:'patrol',path:reverse?[b,a]:[a,b],
        speed:3,wait:{},start:100-length*step/16,end:120,goal:1}})))
    }
    return {frames,checks,idle,previewFeeds,previewLayers,heights,total,workers}
  },status(colony,start))
  const {frames,checks}=result
  assert.ok(frames.every(f=>f.count===1 && Math.abs(f.length-frames[0].length)<.00001))
  assert.deepEqual(frames.map(f=>f.carried),[false,true,true,true,false,false])
  assert.ok(Math.abs(frames[0].x-frames[1].x)<.01)
  assert.ok(Math.abs(frames[3].x-frames[4].x)<.01)
  assert.ok(frames[5].x-frames[0].x>6)
  assert.deepEqual(checks.map(f=>f.stage),[0,1,1,2])
  assert.deepEqual(checks.map(f=>f.feeding),[false,false,true,false])
  assert.ok(checks.every(f=>f.offset>.5 && f.offset<1.4))
  assert.equal(result.idle,null)
  assert.equal(result.previewFeeds,true)
  assert.equal(result.previewLayers,true)
  assert.equal(result.workers,250)
  assert.equal(result.total,120)
  for(const [place,[bottom,top]] of Object.entries(result.heights)){
    assert.ok(bottom> -14 && top-bottom<2.55,place+' · '+JSON.stringify(result.heights))
    if(place.startsWith('lower') || place==='eggRoom')assert.ok(bottom< -11.5 && top< -10.6)
    if(place==='larvae' || place==='pupae')assert.ok(bottom> -11)
  }
}
