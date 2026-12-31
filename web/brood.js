import * as T from './three.module.js'
import { sites } from './trails.js'
import { elapsed } from './routes.js'

const pi=Math.PI
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const noise=n=>Math.sin(n*78.233+41)*43758.5453%1
const sizes=[.247,.86,1.08], radii=[.274,.231,.201]
const previewX=[sites.eggRoom[0],-22.14,-19.55]
const chambers={pass:-34.5,eggs:-32.65,eggRoom:sites.eggRoom[0],larvae:-22.5,pupae:-12.25,lowerNursery:-21.2,lowerVault:-11.6}
const sample=[16,19,15].flatMap((n,stage)=>Array.from({length:n},(_,i)=>({
  stage,place:stage===0?'eggRoom':'larvae',count:1,laid:stage*100+i,progress:i===0?.92:.28+.69*Math.abs(noise(i))
})))

// Body profiles measured along the long axis. The larva curls up at its narrow
// end. Soft folds between the segments and a darker core show through the skin.
function shell(stage) {
  const pos=[],uv=[],rgb=[],idx=[]
  const rows=[30,96,44][stage],sides=24
  const color=new T.Color(),warm=new T.Color(0xbf8156)
  for(let i=0;i<=rows;i++){
    const u=(1-Math.cos(pi*i/rows))/2
    const cap=Math.max(0,4*u*(1-u))
    const fold=Math.pow(.5+.5*Math.cos((u+.018*Math.sin(6*u))*22*pi),2)
    for(let j=0;j<=sides;j++){
      const a=j*2*pi/sides, y=Math.cos(a),z=Math.sin(a)
      let r=radii[stage],x=u-.5,cy=0,cz=0
      if(stage===0){
        r*=Math.sqrt(cap)*(1.12-.25*u)
        cy=.019*(1-cap)
        color.set(0xfffdfa).lerp(warm,.12*u*u)
      } else if(stage===1){
        const neck=smooth((u-.52)/.48)
        r*=cap**.42*(1.12-.31*u-.26*neck)*(1-.081*fold)
        cy=.055*(1-cap)+.245*neck
        cz=.075*(1-cap)
        x-=.088*neck+.055*y*neck*(1-neck)*4
        color.set(0xfff6de).lerp(warm,.23*fold+.57*cap**2*(1-y*y)*(1-neck)+.45*smooth((u-.9)/.1))
        if(u>.984 && y<-.2)color.set(0x986237)
      } else {
        r*=cap**.36*(1-.055*Math.sin(6*u)+.014*Math.cos(a*4+10*u)+.01*Math.sin(43*u+a*3))
        cy=.026*cap
        color.set(0xffe6b9).lerp(warm,.2*(1-cap)+.12*Math.sin(5*u)**2)
        if(u<.047+.012*Math.sin(3*a))color.set(0x805132)
      }
      pos.push(x,cy+y*r,cz+z*r)
      // Diffuse occlusion where the underside meets soil or another body.
      color.multiplyScalar(.52+.48*smooth((y+.98)*.8))
      rgb.push(color.r,color.g,color.b)
      uv.push(u,j/sides)
      if(i && j){
        const k=i*(sides+1)+j,l=k-sides-1
        idx.push(l-1,l,k,l-1,k,k-1)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(idx)
  for(const [name,data,size] of [['position',pos,3],['uv',uv,2],['color',rgb,3]])
    geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
  geo.computeVertexNormals()
  const normals=geo.attributes.normal
  for(let i=0;i<=rows;i++){
    const k=i*(sides+1)
    const n=new T.Vector3().fromBufferAttribute(normals,k).add(new T.Vector3().fromBufferAttribute(normals,k+sides)).normalize()
    for(const j of [k,k+sides])normals.setXYZ(j,n.x,n.y,n.z)
  }
  return geo
}

function silk(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d')
  c.fillStyle='#efe7da'
  c.fillRect(0,0,512,512)
  for(let i=0;i<6300;i++){
    const x=Math.abs(noise(i))*560-24,y=Math.abs(noise(i+6511))*560-24
    c.strokeStyle=i%3?'#ffffff85':'#99734766'
    c.lineWidth=.48+.65*Math.abs(noise(2*i))
    c.beginPath()
    c.moveTo(x,y)
    c.quadraticCurveTo(x+7,y+noise(i+2)*18,x+28*noise(i+3),y+46*noise(i+4))
    c.stroke()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}

// Slice the actual triangulated soil at x, then intersect the slice with z.
// Only two triangles per row are candidates. This also works for moving feet.
export function floorSampler(wall){
  const {parameters:{width,height,widthSegments:n,heightSegments:h},attributes:{position:p}}=wall.geometry
  const origin=wall.position
  return (x,z,level=-10,range=Infinity)=>{
    // At the same x there can be an upper and a lower chamber. Only a
    // floor near the requested gallery can support its brood or its nurses.
    let best=-15,delta=range
    const col=(x-origin.x+width/2)*n/width,k=Math.floor(col),u=col-k
    const lerp=(a,b)=>a+(b-a)*u
    const depth=i=>lerp(p.getZ(i),p.getZ(i+1))+origin.z
    const row=(origin.y+height/2-level)*h/height
    const span=range*h/height
    const bottom=k+Math.min(h,Math.ceil(row+span))*(n+1)
    const top=k+Math.max(0,Math.floor(row-span))*(n+1)
    let b=depth(bottom)
    for(let i=bottom-n-1;i>=top;i-=n+1){
      const j=i+n+1,a=depth(i)
      if(a<=z && b>=z){
        const mid=lerp(p.getZ(j),p.getZ(i+1))+origin.z
        const v=mid>=z?(1-u)*(z-a)/(mid-a||1):1-u+u*(z-mid)/(b-mid||1)
        const hit=origin.y+p.getY(i)+(p.getY(j)-p.getY(i))*v
        if(Math.abs(hit-level)<delta){best=hit;delta=Math.abs(hit-level)}
      }
      b=a
    }
    return best
  }
}

// A small, irregular heap per site. Place pieces against the soil and against
// previously placed neighbours, including when a chamber holds mixed stages.
function arrange(batches,preview,sampleFloor,task,dropped,shapes,expanded){
  const groups=new Map(),items=[]
  for(const b of batches){
    const place=task && task.egg===b.laid && dropped?task.path[task.goal]:b.place
    const key=preview?b.stage:place
    if(!groups.has(key))groups.set(key,[])
    for(let j=0;j<b.count;j++){
      const n=(b.laid||0)%1000003+j+1
      const length=sizes[b.stage]*(1+.07*noise(n))*(b.stage===1?.4+.6*(b.progress??0):1)
      const item={stage:b.stage,laid:b.laid,n,length,r:radii[b.stage]*length,place}
      groups.get(key).push(item)
      items.push(item)
    }
  }
  for(const [key,group] of groups){
    const down=preview?expanded && key===2:key.startsWith('lower')
    const cx=preview?(down?chambers.lowerVault:previewX[key]):chambers[key]
    const level=down || group[0].place==='eggRoom'?-13:cx< -29?-11:cx< -17?-9:-9.8
    const floor=(x,z)=>sampleFloor(x,z,level)
    // Try nearby positions, preferring low, supported placements. The chain
    // of spheres follows the curved larval spine and the flattened egg ends.
    const spacing=Math.max(...group.map(a=>a.length))
    const cols=Math.min(Math.ceil(Math.sqrt(group.length*.53)),Math.max(2,Math.floor((preview?2.55:4.7)/spacing)))
    const rows=Math.min(4,Math.ceil(group.length/cols))
    const width=spacing*.86,depth=Math.min(.44,spacing*(spacing<.32?.55:.41))
    const supports=[]
    for(const [i,a] of group.entries()){
      const x0=cx+width*(i%cols-(cols-1)/2)-(preview && a.stage===1 && i===0?.19:0)
      const z0=12.91+depth*((rows-1)/2-Math.floor(i/cols)%rows)
      const spine=[]
      const geo=shapes[a.stage].attributes.position
      for(let j=1;j<=9;j++){
        const k=Math.round(j/10*(geo.count/25-1))*25
        const l=a.length
        spine.push({x:geo.getX(k+6)*l,y:(geo.getY(k)+geo.getY(k+12))*.5*l,
          z:(geo.getZ(k+6)+geo.getZ(k+18))*.5*l,r:(geo.getZ(k+6)-geo.getZ(k+18))*.452*l})
      }
      let best=Infinity
      for(let trial=0;trial<16;trial++){
        const seed=a.n*23+trial*7
        const x=x0+width*.43*noise(seed+2)
        const z=Math.min(13.71-a.r*.6,z0+depth*.75*noise(seed+4))
        const yaw=noise(seed+6)*(a.stage===0?1.39:.75)+(a.n%2?pi:0)
        const co=Math.cos(yaw),si=Math.sin(yaw)
        const dx=.33*a.length*co,dz=-.33*a.length*si
        const bed=floor(x,z),lo=floor(x-dx,z-dz),hi=floor(x+dx,z+dz)
        const slope=Math.atan2(hi-lo,.66*a.length)+noise(seed+1)*.19
        const points=[]
        let y=-Infinity
        for(const v of spine){
          const u=v.x*Math.cos(slope)-v.y*Math.sin(slope)
          const px=x+co*u+si*v.z,pz=z-si*u+co*v.z
          const py=v.x*Math.sin(slope)+v.y*Math.cos(slope)
          y=Math.max(y,floor(px,pz)+v.r-py)
          for(const b of supports){
            const rr=(b.r+v.r)**2-(px-b.x)**2-(pz-b.z)**2
            if(rr>0)y=Math.max(y,b.y+Math.sqrt(rr)-py)
          }
          points.push({x:px,y:py,z:pz,r:v.r})
        }
        const cost=(y-bed)+Math.max(0,Math.abs(bed-level)-.7)*6+.32*Math.abs(x-x0)+.26*Math.abs(z-z0)
        if(cost<best){
          best=cost
          Object.assign(a,{x,y,z,bed,slope,yaw,points})
        }
      }
      for(const p of a.points){p.y+=a.y;supports.push(p)}
    }
  }
  for(const a of items){
    const others=items.filter(b=>a!==b && Math.abs(a.x-b.x)<2*a.length)
    const gap=p=>(p.x-a.x)**2+(p.y-a.y)**2+(p.z-a.z)**2-p.r**2
    a.contacts=others.map(b=>b.points.reduce((u,v)=>gap(u)<gap(v)?u:v)).sort((u,v)=>gap(u)-gap(v)).slice(0,4)
  }
  return items
}

// Neighbouring brood shades the facing side of each shell. Four small spheres
// suffice here and keep the cost independent of the total population per pixel.
const contacts=['nearA','nearB','nearC','nearD']
function shadeShell(shader){
  shader.vertexShader=contacts.map(name=>'attribute vec4 '+name+';').join('\n')+'\n'+shader.vertexShader.replace(
    '#include <color_vertex>','#include <color_vertex>\n'+
    'vec3 surface=(instanceMatrix*vec4(position,1.)).xyz;\n'+
    contacts.map(name=>'vColor.rgb *= 1. - .48 * (1.-smoothstep('+name+'.w*.74, '+name+'.w*2.35+.001, distance(surface,'+name+'.xyz)));').join('\n'))
}



// Project the soft shadows onto the same triangulated floor as the brood.
// A horizontal quad would disappear into the soil on the steep chamber lips.
function shadows(scene,material,floor){
  const grid=new T.PlaneGeometry(1,1,8,6).rotateX(-pi/2)
  const {position,uv}=grid.attributes
  const mesh=new T.Mesh(new T.BufferGeometry(),material)
  mesh.frustumCulled=false
  scene.add(mesh)
  let capacity=0,count=0
  function begin(size){
    count=0
    if(size<=capacity)return
    capacity=Math.max(64,size*2)
    mesh.geometry.dispose()
    const geo=mesh.geometry=new T.BufferGeometry()
    const coords=new Float32Array(capacity*uv.array.length)
    const indices=[]
    for(let i=0;i<capacity;i++){
      coords.set(uv.array,i*uv.array.length)
      for(const j of grid.index.array)indices.push(i*position.count+j)
    }
    geo.setIndex(indices)
    geo.setAttribute('uv',new T.BufferAttribute(coords,2))
    geo.setAttribute('position',new T.BufferAttribute(new Float32Array(capacity*position.count*3),3).setUsage(T.DynamicDrawUsage))
  }
  function add(x,z,yaw,length,width,cache,level=cache?.bed){
    const attr=mesh.geometry.attributes.position
    if(!cache?.footprint){
      const co=Math.cos(yaw),si=Math.sin(yaw)
      const points=new Float32Array(position.count*3)
      for(let j=0;j<position.count;j++){
        const u=position.getX(j)*length,v=position.getZ(j)*width
        const px=x+co*u+si*v,pz=Math.min(13.98,z-si*u+co*v)
        points.set([px,floor(px,pz,level)+.014,pz],3*j)
      }
      if(cache)cache.footprint=points
      attr.array.set(points,count*points.length)
    }else attr.array.set(cache.footprint,count*cache.footprint.length)
    count++
  }
  function finish(){
    mesh.visible=count>0
    if(!count)return
    mesh.geometry.setDrawRange(0,count*grid.index.count)
    mesh.geometry.attributes.position.needsUpdate=true
  }
  return {begin,add,finish}
}

export function createBrood(scene,shadow,soil){
  const floor=floorSampler(soil)
  const contact=shadows(scene,shadow,floor)
  const tex=silk()
  const types=[.19,.39,.79].map((roughness,i)=>new T.MeshStandardMaterial({
    roughness,vertexColors:true,emissive:0xffe6cf,emissiveIntensity:[.145,.094,.035][i],
    ...(i===2?{map:tex,bumpMap:tex,bumpScale:.053}:{})
  }))
  const shapes=[shell(0),shell(1),shell(2)]
  for(const mat of types)mat.onBeforeCompile=shadeShell
  let meshes=[],capacity=0
  function reserve(total) {
    if(total<=capacity)return
    for(const m of meshes){scene.remove(m);m.dispose()}
    capacity=Math.max(64,total*2)
    meshes=types.map((mat,i)=>{
      for(const name of contacts)shapes[i].setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(capacity*4),4))
      const m=new T.InstancedMesh(shapes[i],mat,capacity)
      m.count=0
      m.frustumCulled=false
      m.instanceMatrix.setUsage(T.DynamicDrawUsage)
      scene.add(m)
      return m
    })
  }
  const part=new T.Object3D()
  let items=[],lastKey='',t=0,carrier,action,landing,grip
  const nurses=new Map()
  // The lower-detail index reuses the exact same vertices and instance transforms.
  const dense=shapes.map(g=>g.index)
  const sparse=shapes.map(g=>{
    const indices=[]
    for(let i=0;i<g.index.count;i+=24*6*3){
      const base=i/(24*6)*25, next=Math.min(base+75,g.attributes.position.count-25)
      for(let j=0;j<24;j+=3)indices.push(base+j,base+j+3,next+j+3,base+j,next+j+3,next+j)
    }
    return new T.Uint16BufferAttribute(indices,1)
  })
  let dormant=false,reduced=false
  function begin(s,time,camera,height){
    dormant=!s.preview && !!s.season?.resting
    const far=camera && camera.position.distanceTo(new T.Vector3(-22,-9,13))>height/21
    if(!!far!==reduced){
      reduced=!!far
      shapes.forEach((g,i)=>g.setIndex((reduced?sparse:dense)[i]))
    }
    t=elapsed(s,time)
    const batches=s.health?(s.preview?sample:s.broodSites||[]):[]
    const sort=s.ants?.find(a=>a.task?.job==='sort')?.task
    const dropped=sort && t>=sort.drop
    const key=JSON.stringify([s.preview,batches,soil.userData.work,sort?.egg,sort?.path[sort.goal],dropped])
    if(lastKey!==key){
      items=arrange(batches,s.preview,floor,sort,dropped,shapes,s.preview && s.workers>80)
      landing=sort && !dropped?arrange(batches,false,floor,sort,true,shapes).find(a=>a.laid===sort.egg):null
      reserve(items.length)
      lastKey=key
    }
    contact.begin(items.length+s.workers)
    nurses.clear()
    action=null
    carrier=null
    if(!items.length)return
    if(s.preview){
      for(const [stage,i] of [5,1,8].entries()){
        const a=items.filter(a=>a.stage===stage)[stage===2?1:0]
        nurses.set(i,{a,strength:1,feeding:stage===1,preview:true})
      }
    } else for(const [i,ant] of (s.ants||[]).entries()){
      const m=ant.task
      if(!m || !['care','sort'].includes(m.job))continue
      const a=items.find(a=>a.laid===m.egg)
      if(!a)continue
      const sorting=m.job==='sort'
      const lifting=sorting && !dropped
      const start=lifting?m.take-8:m.reach,end=lifting?m.take:m.reach+m.wait[m.goal]
      if(sorting && t>=m.take && t<m.drop){
        carrier=a
        const dt=Math.min(t-m.take,m.drop-t)
        const target=t-m.take<m.drop-t?a:landing
        // Ease the mandibles away from the pickup and into the new resting pose.
        grip={target,w:1-smooth(dt/Math.min(.38,(m.drop-m.take)/2))}
        const strength=1-smooth(dt/Math.min(1.55,(m.drop-m.take)/2))
        if(strength>0)nurses.set(i,{a:target,strength})
        continue
      }
      if(t<start || t>end)continue
      const strength=(sorting && dropped?1:smooth((t-start)/1.6))*(lifting?1:smooth((end-t)/1.6))
      nurses.set(i,{a,strength,feeding:!sorting && a.stage===1 && s.larvaeFed})
    }
  }
  function steer(i,pose,scale){
    const {p}=pose
    const nurse=nurses.get(i)
    if(p[1]<-6 && items.length && (!nurse||nurse.strength<1)){
      let avoid=0
      for(const a of items)if(Math.abs(a.bed-p[1])<1.6)avoid=Math.max(avoid,smooth((1.85-Math.abs(a.x-p[0]))/1.1))
      if(avoid){
        const z=p[2]+(Math.min(11.18,p[2])-p[2])*avoid
        const bed=floor(p[0],z,p[1])
        // A shaft may open over another chamber. Never steer down to that floor.
        if(Math.abs(bed-p[1])<.9)pose.p=[p[0],p[1],z]
      }
    }
    if(!nurse)return pose
    // These three demonstration workers have no cargo from the fallback route.
    if(nurse.preview)pose.load=undefined
    const {a,strength:w,feeding}=nurse
    const phase=t*(feeding?2.15:4.3)+i
    const pulse=.5+.5*Math.sin(phase)
    const head=feeding?a.points.at(-1):null
    const right=head?head.x>a.x:a.stage===2
    const angle=(right?2.92:.18)+.06*Math.sin(phase*.31)
    const dx=Math.cos(angle),dz=Math.sin(angle)
    const d=.61*scale+(head?head.r:.38*a.length)+.05*pulse
    const x=(head||a).x-dx*d,z=(head||a).z-dz*d
    const y=floor(x,z,a.bed)
    const groundTilt=Math.atan2(floor(x+dx*.5,z+dz*.5,a.bed)-floor(x-dx*.5,z-dz*.5,a.bed),1)
    const tilt=groundTilt+(head?.y>y+.27?.18:0)
    const dest=[x,y,z]
    const from=Math.atan2(pose.vector[2],pose.vector[0])
    const direction=from+w*Math.atan2(Math.sin(angle-from),Math.cos(angle-from))
    const dip=Math.max(-.14,Math.min(.104,((head||a).y-y)/scale-.176-.65*tilt))+.038*pulse
    if(w>.85 && !action && !pose.load)action={a,i,feeding,right}
    return {...pose,p:pose.p.map((v,k)=>v+(dest[k]-v)*w),vector:[Math.cos(direction),Math.tan(tilt*w),Math.sin(direction)],
      inspecting:w,feeding,turn:0,returning:false,lean:dip*w,walking:w<.96,speed:4,job:'care'}
  }
  function instance(stage,points=[]){
    const m=meshes[stage]
    for(const [i,name] of contacts.entries()){
      const p=points[i]
      const attr=m.geometry.attributes[name]
      attr.setXYZW(m.count,p?.x||0,p?.y||0,p?.z||0,p?.r||0)
    }
    m.setMatrixAt(m.count++,part.matrix)
  }
  function cargo(matrix,h){
    if(!carrier)return
    const {stage,r,length}=carrier
    const {w,target}=grip
    part.position.set(.61+r,h-.046+r*.38,0).applyMatrix4(matrix)
    part.position.lerp(target,w)
    part.quaternion.setFromRotationMatrix(new T.Matrix4().extractRotation(matrix))
    part.rotateY(pi/2)
    const rest=new T.Euler(0,target.yaw,target.slope,'YXZ')
    part.quaternion.slerp(new T.Quaternion().setFromEuler(rest),w)
    part.scale.setScalar(length)
    part.updateMatrix()
    carrier.moving=part.position.clone()
    action={a:carrier,moving:true}
    instance(stage)
  }
  function draw(){
    for(const a of items){
      if(a===carrier)continue
      a.moving=null
      const {x,y,z,stage,slope,yaw,length,r,bed}=a
      const flex=stage===1 && !dormant?.019*Math.sin(.94*t+a.n):0
      part.position.set(x,y,z)
      part.rotation.set(0,yaw,slope+flex,'YXZ')
      part.scale.set(length,length*(1+flex),length)
      part.updateMatrix()
      instance(stage,a.contacts)
      if(y-bed>1.65*r)continue
      contact.add(x,z,yaw,length*1.8,r*4.8,a)
    }
    contact.finish()
    for(const m of meshes){
      m.instanceMatrix.needsUpdate=true
      if(m.count)for(const name of contacts)m.geometry.attributes[name].needsUpdate=true
    }
  }
  return {floor,begin(s,time,camera,height){begin(s,time,camera,height);for(const m of meshes)m.count=0},steer,cargo,draw,footprint:contact.add,
    get items(){return items},get action(){return action},get carrier(){return carrier}}
}
