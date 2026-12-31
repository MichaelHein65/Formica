import {dropCapacity} from './sources.js'
import * as T from './three.module.js'
import { tanks,bridges,galleries,digWork,dugSegments } from './modules.js'
import { queen, food, water } from './routes.js'
import { edges, sites, tunnels } from './trails.js'
import { createBrood } from './brood.js'
import { createQueen } from './queen.js'
import { createWorkers } from './workers.js'

const v=p=>new T.Vector3(...p)
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b))
const pi=Math.PI
const material=(color,options={})=>new T.MeshStandardMaterial({color,...options})

function painted(size,draw) {
  const img=document.createElement('canvas')
  img.width=img.height=size
  draw(img.getContext('2d'),size)
  const tex=new T.CanvasTexture(img)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}

export function habitat(scene) {
  let seed=762
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const backdrop=painted(768,(ctx,n)=>{
    const g=ctx.createLinearGradient(0,0,n,n)
    g.addColorStop(0,'#e1dea9');g.addColorStop(.38,'#726f41')
    g.addColorStop(.55,'#48432d');g.addColorStop(1,'#291e16')
    ctx.fillStyle=g;ctx.fillRect(0,0,n,n)
    for(let i=0;i<460;i++){
      const x=rand()*n,y=rand()*n,r=6+rand()*53
      const spot=ctx.createRadialGradient(x,y,0,x,y,r)
      const c=['#ffedab','#fafcdc','#162512','#2e3810','#2c160c'][i%5]
      spot.addColorStop(0,c+'51');spot.addColorStop(.72,c+'3a');spot.addColorStop(1,c+'00')
      ctx.fillStyle=spot;ctx.fillRect(x-r,y-r,2*r,2*r)
    }
  })
  scene.background=backdrop
  scene.userData.revision=0
  const loader=new T.TextureLoader()
  function mapped(url,color=0xffffff,roughness=.92) {
    const map=loader.load('/'+url+'.png',()=>scene.userData.revision++)
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.MirroredRepeatWrapping
    map.anisotropy=4
    return material(color,{map,bumpMap:map,bumpScale:.105,roughness})
  }
  const earth=mapped('soil'), bark=mapped('bark',0xd39b69), moss=mapped('moss')
  const graphite=material(0x302c28,{roughness:.36,metalness:.28})
  const brass=material(0xc89155,{roughness:.31,metalness:.4})
  const glass=material(0xdbf8ff,{roughness:.08,transparent:true,opacity:.115,depthWrite:false,side:T.DoubleSide})
  const glint=new T.MeshBasicMaterial({color:0xfff7dc,transparent:true,opacity:.48,depthWrite:false})
  const shade=new T.MeshBasicMaterial({map:painted(64,c=>{
    const f=c.createRadialGradient(32,32,1,32,32,32)
    f.addColorStop(0,'#1c0c05e6');f.addColorStop(1,'#15070000')
    c.fillStyle=f;c.fillRect(0,0,64,64)
  }),transparent:true,depthWrite:false})
  function mesh(geo,mat,x=0,y=0,z=0) {
    const m=new T.Mesh(geo,mat)
    m.position.set(x,y,z)
    scene.add(m)
    return m
  }
  const cube=new T.BoxGeometry(), ball=new T.SphereGeometry(1,28,18)
  function box(mat,x,y,z,w,h,d){
    const m=mesh(cube,mat,x,y,z)
    m.scale.set(w,h,d)
    return m
  }
  function oval(mat,x,y,z,w,h,d) {
    const m=mesh(ball,mat,x,y,z)
    m.scale.set(w,h,d)
    return m
  }
  function spot(x,z,w,d,y=.015){
    const m=mesh(new T.PlaneGeometry(w,d),shade,x,y,z)
    m.rotation.x=-pi/2
  }
  function cylinder(mat,x,y,z,r,h,top=r,open=false){
    return mesh(new T.CylinderGeometry(top,r,h,56,1,open),mat,x,y,z)
  }

  // Cut a depth field into the exposed loam. The galleries follow the same
  // centerlines used by the workers. At the top the entrance meets the surface.
  const chambers=[[-36.5,-9.6,6.45,2.18],[-21.9,-7.3,4.7,1.76],[-12.6,-8.4,3.8,1.67],
    [-31.3,-4.1,3.6,1.48],[-8,-4.3,3,1.25]]
  const [ex,ey]=sites.eggRoom
  chambers.push([ex,ey+.65,2.18,1.35])

  // Cut the actual routes, including space for a worker to turn at a bend.
  // Steep climbs need clearance on both sides, flat paths mainly overhead.
  function passage([x,y],[u,v]){
    const dx=u-x,dy=v-y,len2=dx*dx+dy*dy
    const steep=dy*dy/len2
    return {x,y:y+.33-.28*steep,dx,dy,len2,falloff:1.72-.88*steep}
  }
  function cutPassages(lines,x,y){
    let field=0
    for(const l of lines){
      const rx=x-l.x,ry=y-l.y
      if(rx<Math.min(0,l.dx)-1.3 || rx>Math.max(0,l.dx)+1.3)continue
      const t=clamp((rx*l.dx+ry*l.dy)/l.len2)
      field=Math.max(field,1.21-l.falloff*((rx-t*l.dx)**2+(ry-t*l.dy)**2))
    }
    return field
  }
  const lines=tunnels.map(([a,b])=>passage(a,b))
  function depth(x,y) {
    let a=0
    for(const [cx,cy,w,h] of chambers) {
      const field=1-((x-cx)/w)**2-((y-cy)/h)**2
      a=Math.max(a,field*3)
    }
    return clamp(Math.max(a,cutPassages(lines,x,y)))
  }
  let nestSoil
  const heathParts=[],sands={}
  const markHeath=start=>{
    for(const obj of scene.children.slice(start)){obj.userData.heath=true;heathParts.push(obj)}
  }
  for(const [id,{left,right}] of Object.entries(tanks)) {
    const start=scene.children.length,savedSeed=seed
    const w=right-left,x=(right+left)/2
    const front=new T.PlaneGeometry(w,15,Math.round(w*6),92)
    const pos=front.attributes.position, colors=[]
    for(let i=0;i<pos.count;i++) {
      const px=pos.getX(i)+x,py=pos.getY(i)-7.5
      const d=left<0?depth(px,py):0
      const band=.81+.09*Math.sin(px*.14+py*1.46)+.08*rand()
      const light=(1-d*.65)*band*(1-.38*Math.exp(py*.44))
      colors.push(light,light*.93,light*.82)
      pos.setZ(i,-d*4.38-(.03+d*.26)*rand())
      front.attributes.uv.setXY(i,px/15,(py-d*1.3)/15)
    }
    front.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    front.computeVertexNormals()
    const cut=earth.clone()
    cut.vertexColors=true
    // Project the surrounding soil onto steep tunnel walls, avoiding smeared UVs.
    cut.onBeforeCompile=shader=>{
      const decl='varying vec3 localPos; varying vec3 localNormal;\n'
      shader.vertexShader=decl+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n localPos=position; localNormal=normal;')
      shader.fragmentShader=decl+shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 blending=pow(abs(normalize(localNormal)),vec3(4.));
        blending/=max(dot(blending,vec3(1)),0.0001);
        vec3 uvw=localPos/10.;
        diffuseColor*=texture2D(map,uvw.zy)*blending.x+
                      texture2D(map,uvw.xz)*blending.y+
                      texture2D(map,uvw.xy)*blending.z;
      `)
    }
    const wall=mesh(front,cut,x,-7.5,14)
    if(left<0)nestSoil=wall
    // Rear and sides of the soil block.
    box(earth,x,-7.5,-2.4,w,14.96,23.2)
    for(const side of [left,right])box(earth,side,-7.5,11.58,.045,14.95,4.8)
    const ground=new T.PlaneGeometry(w,28,Math.round(w*1.6),62)
    const gp=ground.attributes.position
    for(let i=0;i<gp.count;i++) {
      const px=x+gp.getX(i),z=-gp.getY(i)
      const d=left<0?depth(px,0):0
      const weight=clamp((z-9.15)/4.85)
      gp.setY(i,-z+weight*d*4.38)
      const back=clamp((3-z)*.08)
      gp.setZ(i,back*(2.5+Math.sin(px/3)*1.3+Math.sin(z*1.2)*.4+rand()*.36))
      ground.attributes.uv.setXY(i,px/10,z/10)
    }
    ground.computeVertexNormals()
    const sand=earth.clone();sand.color.set(left<0?0xffdda6:0xffecbd)
    if(id==='heath')sand.color.set(0xffce96)
    sands[id]=sand
    const floor=mesh(ground,sand,x)
    floor.rotation.x=-pi/2
    floor.receiveShadow=true
    floor.userData.walk='ground'
    for(const y of [-15.35,16.3]){
      if (y<0) box(graphite,x,y,0,w+.65,.7,28.6)
      else {
        for(const z of [-14,14])box(graphite,x,y,z,w+.65,.7,.74)
        for(const xx of [left,right])box(graphite,xx,y,0,.72,.69,28.6)
        const lid=mesh(new T.PlaneGeometry(w,28),new T.MeshStandardMaterial({color:0x39362f,roughness:.72}),x,y,0)
        lid.rotation.x=-pi/2
        lid.userData.lid=true
      }
      box(brass,x,y+.14,14.32,w+.55,.045,.04)
    }
    for(const side of [left,right]) {
      for(const z of [-14,14]) {
        box(graphite,side,.37,z,.36,31.5,.36)
        box(glint,side+.19,8,z,.055,15.75,.05)
      }
      // Glass panels leave a socket open around the connecting pipe.
      const socket=Object.values(bridges).find(b=>b.points[1][0]===side||b.points[2][0]===side)
      if(socket) {
        const z=socket.points[1][2]
        for(const [a,b] of [[-14,z-1.9],[z+1.9,14]])box(glass,side,8,(a+b)/2,.045,16,b-a)
        for(const [y,h] of [[1.8,3.6],[11.73,8.54]])box(glass,side,y,z,.045,h,3.8)
      } else box(glass,side,8,0,.045,16,28)
    }
    box(glass,x,8,-14,w,16,.035)
    box(graphite,x,-.18,14.08,w,.27,.25)
    box(glint,x,.065,14.08,w,.032,.06)
    spot(x,1,w*1.55,57,-15.86)
    if(id==='heath'){markHeath(start);seed=savedSeed}
  }
  // Recut only the lower strip. Rebuild from the original mesh on every change
  // so previewing a larger nest never alters the keeper's actual galleries.
  const geo=nestSoil.geometry,original=geo.attributes.position.array.slice()
  const originalColors=geo.attributes.color.array.slice()
  let previousWork=''
  function excavate(s){
    const work=galleries.map(g=>s.modules?.forest[g.chamber]||0)
    const key=work.join('/')
    if(key===previousWork)return
    if(previousWork || work.some(Boolean)){
      const {position:p,color}=geo.attributes
      const fronts=galleries.map((g,i)=>{
        const n=work[i]/digWork,whole=Math.floor(n)
        const line=g.nodes.slice(0,whole+1).map(k=>sites[k])
        if(n>whole)line.push(line.at(-1).map((v,j)=>v+(sites[g.nodes[whole+1]][j]-v)*(n-whole)))
        return {lines:line.slice(1).map((p,j)=>passage(line[j],p)),width:clamp(n-g.points.length+1),center:g.points.at(-1)}
      })
      for(let i=0;i<p.count;i++){
        const x=p.getX(i)+nestSoil.position.x,y=p.getY(i)+nestSoil.position.y
        if(y> -7 || x< -25 || x> -8)continue
        let a=0
        for(const {lines,width,center:[cx,cy]} of fronts){
          if(width)a=Math.max(a,3*(1-((x-cx)/(2.55*width))**2-((y-cy-.67)/(1.39*width))**2))
          a=Math.max(a,cutPassages(lines,x,y))
        }
        const offset=i*3,d=clamp(a)
        const change=Math.max(0,d-depth(x,y))
        p.setZ(i,original[offset+2]-change*4.38)
        for(let j=0;j<3;j++)color.array[offset+j]=originalColors[offset+j]*(1-.65*change)
      }
      p.needsUpdate=color.needsUpdate=true
      geo.computeVertexNormals()
      geo.computeBoundingSphere()
    }
    scene.userData.revision++
    previousWork=key
    nestSoil.userData.work=key
  }
  const cap=box(glass,52,5.53,10.5,.045,3.86,3.8)
  const table=bark.clone()
  table.color.set(0x4c3021)
  box(table,0,-16.31,0,380,.8,220)
  const rampMat=bark.clone()
  rampMat.color.set(0xffda9b)
  for(const [id,{points:crossing}] of Object.entries(bridges)){
    const start=scene.children.length,center=(crossing[1][0]+crossing[2][0])/2,z0=crossing[1][2]
    for(const j of [0,2]) {
      const [x,y,z]=crossing[j], [u,h]=crossing[j+1]
      const len=Math.hypot(u-x,h-y), angle=Math.atan2(h-y,u-x)
      const plank=box(rampMat,(x+u)/2,(y+h)/2,z,len,.38,3)
      plank.rotation.z=angle
      plank.translateY(-.19)
      for(let i=1;i<18;i++) {
        const t=i/18
        box(bark,x+t*(u-x),y+t*(h-y),z,.09,.08,2.96).rotation.z=angle
      }
      spot((x+u)/2,z,len*1.37,5)
    }
    const tube=cylinder(glass,center,5.48,z0,1.67,12,1.67,true)
    tube.rotation.z=pi/2
    tube.material=glass.clone()
    tube.material.opacity=.19
    box(rampMat,center,3.94,z0,12,.12,1.45)
    for(const x of [crossing[1][0],crossing[2][0]]) {
      for(const [r,len,mat] of [[1.97,1.38,graphite],[2.015,.24,brass]]) {
        const ring=cylinder(mat,x,5.48,z0,r,len,r,true)
        ring.rotation.z=pi/2
        ring.material.side=T.DoubleSide
      }
      for(const shift of [-.69,.69])mesh(new T.RingGeometry(1.63,1.98,56),graphite,x+shift,5.48,z0).rotation.y=pi/2
    }
    for(const [dy,dz] of [[1.22,1.12],[-1.28,1.04],[1.04,1.29]])
      box(glint,center,5.48+dy,z0+dz,10.64,.045,.045)
  
    if(id==='heath')markHeath(start)
  }
  // High density surface detail uses instancing for the grains and foliage.
  function batch(geometry,material,n,init){
    const m=new T.InstancedMesh(geometry,material,n)
    const obj=new T.Object3D()
    for(let i=0;i<n;i++) {
      const tint=init(obj,i)
      obj.updateMatrix();m.setMatrixAt(i,obj.matrix)
      if(tint)m.setColorAt(i,tint)
    }
    m.castShadow=true
    scene.add(m)
    return m
  }
  batch(new T.IcosahedronGeometry(1,0),material(0xffffff),1900,(o,i)=>{
    const left=i%3!==0
    const x=left?-51.6+rand()*58.2:19.3+rand()*32.4,z=rand()*13.8
    const r=(.026+rand()**5*.16)*(z>6?.65:1)
    o.position.set(x,-.005,z)
    o.scale.set(r*1.37,r*.76,r)
    o.rotation.set(rand(),rand()*4,rand())
    return new T.Color().setHSL(.07+rand()*.045,.34,.24+.5*rand())
  })
  const stone=mapped('soil',0x75797c)
  for(const [x,z,r] of [[-44,1,5],[-46,-6,6],[-32,-6,6],[-39,-7,7],[-20,-3,4],[-13,-7,4.8],
    [-4,-5,4],[25,-7,5],[42,-6,5],[48,0,3],[-50,6,2.1],[-24,4,1.8]]) {
    spot(x,z,r*3.1,r*2.7)
    for(let j=0;j<7;j++) {
      const size=r*(j===0?1:.22+rand()*.56)
      const rock=oval(j%4===0?stone:moss,x+(rand()-.5)*r,Math.max(0,-z*.32)+rand()*.8,z+(rand()-.5)*r,
        size*1.1,size*.55,size*.85)
      rock.userData.walk='ground'
      rock.castShadow=true
      rock.rotation.set(rand()*.42,rand()*.4,rand()*.38)
    }
  }
  let branchIndex=0
  const branch=(pts,radius)=>{
    const curve=new T.CatmullRomCurve3(pts.map(v))
    const tube=new T.TubeGeometry(curve,48,radius,14,false)
    const pos=tube.attributes.position
    for(let i=0;i<pos.count;i++){
      const t=Math.floor(i/15)/48
      const p=curve.getPointAt(t)
      const a=new T.Vector3().fromBufferAttribute(pos,i).sub(p)
      a.multiplyScalar((1-.91*t)*(1+.12*Math.sin(i*2.513)+.08*rand())).add(p)
      pos.setXYZ(i,a.x,a.y,a.z)
    }
    tube.computeVertexNormals()
    const stem=mesh(tube,bark)
    stem.castShadow=true
    stem.userData.walk='branch'+branchIndex++
  }
  branch([[-49,0,-1],[-42,4,-3],[-37,9,-4],[-33,8,-5],[-25,3,0],[-20,1,2],[-16,0,3]],3.5)
  branch([[-35,8,-4],[-31,10,-7],[-29,11,-7],[-26,14,-8]],1.35)
  branch([[-41,5,-2],[-40,3,2],[-37,1,4],[-32,0,6]],1.65)
  branch([[-27,4,-1],[-22,5,-3],[-17,4,-4],[-13,2,-5]],1)
  branch([[22,0,-9],[25,3,-7],[30,4,-4],[34,1,-1],[38,0,0]],1.5)
  greenery()
  function greenery() {
    const grass=new T.PlaneGeometry(1,1,2,7)
    const pos=grass.attributes.position
    for(let i=0;i<pos.count;i++){
      const t=pos.getY(i)+.5
      pos.setXYZ(i,pos.getX(i)*(1-t**2),t,t*t*.39+.12*Math.abs(pos.getX(i)))
    }
    grass.computeVertexNormals()
    const leaf=material(0xffffff,{side:T.DoubleSide,roughness:.66})
    const bushes=Array.from({length:65},(_,i)=>[i%2?-49+rand()*53:21+rand()*29,-11+rand()*11,3+rand()*9])
    batch(grass,leaf,1250,(o,i)=>{
      const [x,z,h]=bushes[i%bushes.length]
      o.position.set(x+rand()*1.7,0,z+rand()*1.6-1)
      o.scale.set(.075+rand()*.21,h*(.31+.62*rand()),h*.7)
      o.rotation.set(rand()*.56-.18,rand()*6.28,rand()*.7-.35,'YXZ')
      return new T.Color().setHSL(.18+rand()*.09,.5+rand()*.28,.16+rand()*.23)
    })
    const leafGeo=new T.SphereGeometry(1,9,6)
    const fern=[]
    for(const [x,y,z] of [[-46,3,-2],[-26,2,-5],[-12,1,-3],[26,1,-4],[46,2,-6]]) {
      for(let j=0;j<8;j++){
        const a=rand()*pi*2, len=3+rand()*5
        const base=new T.Vector3(x,y,z)
        const along=t=>base.clone().add(new T.Vector3(Math.cos(a)*t,1.9*t-t*t,Math.sin(a)*t).multiplyScalar(len))
        const curve=new T.CatmullRomCurve3([0,.33,.66,1].map(along))
        mesh(new T.TubeGeometry(curve,12,.048,5,false),material(0x719430))
        for(let i=2;i<14;i++) for(const d of [-1,1]) {
          const t=i/14, p=along(t),side=a+d*1.07
          const size=(1-t*.84)*len*.196
          fern.push([p,side,size])
        }
      }
    }
    batch(leafGeo,leaf,fern.length,(o,i)=>{
      const [p,angle,r]=fern[i]
      o.position.copy(p);o.rotation.set(0,-angle,.31,'YXZ')
      o.translateX(r*.86);o.scale.set(r,.044,r*.28)
      return new T.Color().setHSL(.24,.68,.26+rand()*.13)
    })
    const flowers=[]
    for(let i=0;i<14;i++){
      const x=28+rand()*21,y=6+rand()*7,z=-11+rand()*9
      cylinder(leaf,x,y/2,z,.046,y)
      oval(brass,x,y,z,.32,.32,.26)
      for(let j=0;j<10;j++) flowers.push([x,y,z,j*pi/5])
    }
    batch(leafGeo,leaf,flowers.length,(o,i)=>{
      const [x,y,z,a]=flowers[i]
      o.position.set(x+.63*Math.cos(a),y+.63*Math.sin(a),z)
      o.scale.set(.53,.19,.085);o.rotation.set(0,0,a)
      return new T.Color(0xfff4d0)
    })
  }
  for(const [x,,z] of [food,water]) {
    spot(x,z,6,4)
    cylinder(bark,x,.115,z,1.65,.23,1.9)
    cylinder(material(0xbe9769,{roughness:.84}),x,.24,z,1.88,.04)
    mesh(new T.TorusGeometry(1.81,.066,10,48),bark,x,.24,z).rotation.x=pi/2
  }
  // The keeper supplies a sugar droplet and small pieces of protein together.
  const nectar=oval(material(0xffbe40,{roughness:.12,transparent:true,opacity:.86}),36.94,.27,7.46,.84,.38,.72)
  const [dx,dy,dz]=sites.cliff
  const dew=oval(material(0xffb533,{roughness:.08,transparent:true,opacity:.9}),dx,dy+.09,dz,1,1,1)
  const shine=oval(glint,dx,dy,dz,.12,.04,.07)
  const morsels=[]
  const morselMat=mapped('bark',0xde9258)
  for(let i=0;i<6;i++) {
    const m=oval(morselMat,36.46+(i%3)*.51,.38,6.17+Math.floor(i/3)*.4,.33,.15,.22)
    m.rotation.y=i*1.27
    morsels.push(m)
  }
  spot(37,7,3.8,2.4,.267)
  const aqua=material(0xa6e6f4,{transparent:true,opacity:.61,roughness:.16})
  const level=cylinder(aqua,45,2,5,1.21,1)
  cylinder(glass,45,2.78,5,1.31,4.7)
  cylinder(graphite,45,.57,5,1.48,.55)
  cylinder(brass,45,5.16,5,1.32,.12)
  cylinder(glint,45,2.82,6.27,.05,4.42)
  // Independent seed so adding a module never moves the original climbing surfaces.
  const heathStart=scene.children.length
  seed=7331
  const heather=material(0xffffff,{roughness:.72})
  const blooms=[],stems=[]
  for(let i=0;i<42;i++){
    const x=66+rand()*29,z=-12+rand()*9
    const radius=1.1+rand()*3.8
    const rock=oval(i%3?moss:stone,x,-z*.24,z,radius,radius*.63,radius*.76)
    rock.rotation.set(rand()*.7,rand()*3,rand()*.45)
    rock.castShadow=true
    if(i%3===0)spot(x,z,radius*3,radius*2)
    for(let j=0;j<4;j++){
      const h=3+rand()*8,dx=rand()*2-1
      const base=x+(rand()-.5)*2
      stems.push({base,h,dx,z})
      for(let k=0;k<8;k++){
        const t=.65+.35*k/8
        blooms.push([base+t*dx+.15*Math.sin(k*2),h*t,z+.14*Math.cos(k*2)])
      }
    }
  }
  batch(new T.CylinderGeometry(.034,.071,1,5),material(0x75622a),stems.length,(o,i)=>{
    const {base,h,dx,z}=stems[i]
    o.position.set(base+dx/2,h/2,z)
    o.rotation.z=-Math.atan2(dx,h)
    o.scale.set(1,Math.hypot(dx,h),1)
  })
  batch(new T.IcosahedronGeometry(1,0),heather,blooms.length,(o,i)=>{
    o.position.set(...blooms[i])
    o.scale.set(.18,.26,.18)
    o.rotation.set(rand(),rand(),rand())
    return new T.Color().setHSL(.84+rand()*.13,.26+rand()*.27,.44+rand()*.33)
  })
  batch(new T.IcosahedronGeometry(1,0),heather,720,(o,i)=>{
    const r=.028+rand()**5*.16
    o.position.set(64.5+rand()*32,.01,rand()*13.7)
    o.rotation.set(rand(),rand(),rand())
    o.scale.set(1.4*r,.69*r,r)
    return new T.Color().setHSL(.088,.37,.31+rand()*.36)
  })
  for(const [x,z,r] of [[68,1,2.25],[79,1,2.4],[85,1.3,1.8],[94,1,2.1]]){
    oval(moss,x,.26,z,r,r*.49,r*.87)
    spot(x,z,3*r,2.6*r)
  }
  markHeath(heathStart)
  // Opaque substrate and fixed decorations are independent of the moving layer.
  for(const obj of scene.children){
    if(obj.isMesh && (!obj.material.transparent || obj.material===shade) && !morsels.includes(obj)){
      obj.layers.set(1)
      obj.matrixAutoUpdate=false
      obj.updateMatrix()
    }
  }
  let extended,lastSand
  const brood=createBrood(scene,shade,nestSoil)
  const refuse=batch(new T.IcosahedronGeometry(1,0),material(0x573820),40,(o,i)=>{
    const a=2.4*i,r=.17*Math.sqrt(i)
    o.position.set(sites.bin[0]+r*Math.cos(a),.089,sites.bin[2]+r*Math.sin(a))
    o.scale.set(.12,.09,.16)
    o.rotation.set(0,i,i*.3)
  })
  refuse.frustumCulled=false
  // Stable grain positions across reloads without consuming the terrain RNG.
  const grainsPerSegment=32
  const spoil=batch(new T.IcosahedronGeometry(1,0),material(0xffffff),
    galleries.reduce((n,g)=>n+g.points.length,0)*grainsPerSegment,(o,i)=>{
      const segment=Math.floor(i/grainsPerSegment)
      const angle=Math.sin(i*12.77)*.95
      const radius=.92+.13*segment+.64*(1+Math.sin(i*3.47))
      const size=.09+.055*Math.cos(i*4.11)
      o.position.set(-38.6+Math.sin(angle)*radius,size*.52,11.7-Math.cos(angle)*radius)
      o.rotation.set(i,i*.27,i*.9)
      o.scale.set(size*1.35,size,size*.89)
      return new T.Color(segment<6?0xad6939:0xe9b372).multiplyScalar(.62+.36*Math.sin(i*2.7))
    })
  spoil.frustumCulled=false
  const trails=new Map()
  function updateTrails(s) {
    for(const line of trails.values())line.visible=false
    if(!s.activity || !s.showTrails)return
    for(const [key,strength] of Object.entries(s.activity.trails)){
      const e=edges[key]
      if(!e)continue
      if(!trails.has(key)){
        const line=new T.Line(new T.BufferGeometry().setFromPoints(e.points.map(p=>v(p).add(new T.Vector3(0,.1,0)))),
          new T.LineDashedMaterial({color:0xffdd85,transparent:true,depthWrite:false,dashSize:.48,gapSize:.26}))
        line.computeLineDistances()
        scene.add(line)
        trails.set(key,line)
      }
      const line=trails.get(key)
      line.visible=true
      line.material.opacity=Math.min(.95,.12+Math.sqrt(strength))
    }
  }
  const key=new T.DirectionalLight(0xffebce,2.22)
  key.position.set(-24,52,29)
  key.castShadow=true
  key.shadow.mapSize.set(2048,2048)
  Object.assign(key.shadow.camera,{left:-57,right:57,top:44,bottom:-44,near:1,far:132})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias=.03
  key.shadow.bias=-.00015
  scene.add(new T.HemisphereLight(0xffefda,0xe6a16c,1.11),key)
  const rim=new T.DirectionalLight(0xffdc87,1.6)
  rim.position.set(13,17,-32)
  scene.add(rim)
  const nestLight=new T.PointLight(0xffd5a4,14,12)
  nestLight.position.set(-37,-6,15)
  scene.add(nestLight)
  spot(-36,12.25,5.7,1.94,-10.998)
  for(const obj of scene.children)if(obj.isLight)obj.layers.enable(1)
  let lastLight
  const drawQueen=createQueen(scene,queen)
  const drawWorkers=createWorkers(scene,shade)
  return (s,time,camera,height)=>{
    // Retain diffuse observation light behind the glass even at night.
    const year=s.preview || s.started===false?null:s.season
    const sun=year?Math.round(year.sun*30)/30:1
    const cold=year?Math.round((22-year.mean)*2)/32:0
    const light=sun+100*cold
    if(light!==lastLight){
      lastLight=light
      key.intensity=2.22*(.44+.56*sun)*(1-.18*cold)
      rim.intensity=1.6*(.45+.55*sun)
      key.color.set(0xffebce).lerp(new T.Color(0xc5daf9),.48*cold+.45*(1-sun))
      rim.color.set(0xffdc87).lerp(new T.Color(0xbad9ff),.5*cold+.4*(1-sun))
      scene.userData.revision++
    }
    const connected=!!s.modules?.heath.connected
    if(extended!==connected){
      for(const part of heathParts)part.visible=connected && !part.userData.lid
      cap.visible=!connected
      extended=connected
      scene.userData.revision++
    }
    const sandKey=s.modules && [s.modules.meadow.moisture,s.modules.heath.moisture].join('/')
    if(s.modules && lastSand!==sandKey){
      lastSand=sandKey
      scene.userData.revision++
      for(const id of ['meadow','heath']){
        sands[id].color.set(id==='heath'?0xffce96:0xffecbd).multiplyScalar(1.18-.004*s.modules[id].moisture)
      }
    }
    excavate(s)
    spoil.count=grainsPerSegment*dugSegments(s)
    drawQueen(time/1000,s.health>0,camera,year?.resting)
    brood.begin(s,time,camera,height)
    drawWorkers(s,time,brood,camera,height)
    brood.draw()
    level.scale.y=4.26*s.water/100
    level.visible=!!s.water
    level.position.y=.83+level.scale.y/2
    dew.visible=shine.visible=!s.preview && !!s.drop
    const size=Math.cbrt((s.drop||0)/dropCapacity)
    dew.scale.set(.69*size,.44*size,.61*size)
    dew.position.y=dy+.09*size
    shine.position.set(dx-.15*size,dy+.49*size,dz+.2*size)
    shine.scale.set(.13*size,.035*size,.06*size)
    nectar.visible=!!s.food
    const radius=Math.cbrt(s.food/100)
    nectar.scale.set(.84*radius,.38*radius,.72*radius)
    morsels.forEach((m,i)=>m.visible=i<Math.ceil(s.food*6/100))
    updateTrails(s)
    refuse.count=s.activity?Math.min(40,s.activity.dump):0
    return brood
  }
}
