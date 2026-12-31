import * as T from './three.module.js'
import { elapsed } from './routes.js'
import { workerAt } from './trails.js'

export function createWorkers(scene, shadow) {
  const max=80
  const mesh=(geo,color,n,roughness=.45)=>{
    const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color,roughness}),n)
    m.frustumCulled=false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(m)
    return m
  }
  const sphere=new T.SphereGeometry(1,22,16)
  const bodies=mesh(sphere,0x211715,max*4,.31)
  const cuticle=new Uint8Array(128*128)
  crypto.getRandomValues(cuticle)
  const grain=new T.DataTexture(cuticle,128,128,T.RedFormat)
  grain.needsUpdate=true
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  bodies.material.bumpMap=grain
  bodies.material.bumpScale=.021
  bodies.material.roughness=.39
  const limbs=mesh(new T.CylinderGeometry(.68,1,1,6),0x382015,max*28)
  const small=mesh(new T.SphereGeometry(1,8,5),0x241814,max*4,.42)
  const fine=mesh(new T.CylinderGeometry(.63,1,1,3),0x382015,max*14)
  const eyes=mesh(sphere,0x0b0806,max*2,.17)
  const loads=mesh(sphere,0xffb345,max)
  const refuse=mesh(new T.IcosahedronGeometry(1,0),0x6a462b,max)
  const shade=new T.InstancedMesh(new T.PlaneGeometry(1.7,.96).rotateX(-Math.PI/2),shadow,max)
  shade.frustumCulled=false
  scene.add(shade)
  const all=[bodies,limbs,eyes,loads,refuse,shade,small,fine]
  const perAnt=all.map(m=>m.instanceMatrix.count/max)
  const frustum=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Sphere(new T.Vector3(),1.44)
  let capacity=max
  function reserve(total){
    if(total<=capacity)return
    capacity=Math.ceil(total/64)*64
    for(const [i,m] of all.entries()){
      m.dispose()
      m.instanceMatrix=new T.InstancedBufferAttribute(new Float32Array(16*capacity*perAnt[i]),16)
      m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    }
  }
  const root=new T.Object3D(), part=new T.Object3D()
  const a=new T.Vector3(), b=new T.Vector3(), up=new T.Vector3(0,1,0)
  function add(m) {
    part.updateMatrix()
    part.matrix.premultiply(root.matrix)
    m.setMatrixAt(m.count++,part.matrix)
  }
  function oval(m,x,y,z,w,h,d) {
    part.position.set(x,y,z)
    part.scale.set(w,h,d)
    part.rotation.set(0,0,0)
    add(m)
  }
  function bone(x,y,z,x2,y2,z2,width,target=limbs) {
    a.set(x,y,z)
    b.set(x2,y2,z2)
    part.position.lerpVectors(a,b,.5)
    part.scale.set(width,a.distanceTo(b),width)
    part.quaternion.setFromUnitVectors(up,b.sub(a).normalize())
    add(target)
  }
  return (state,time,brood,camera,height)=>{
    reserve(state.workers)
    if(camera)frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    all.forEach(m=>m.count=0)
    const seconds=elapsed(state,time)
    for(let i=0;i<(state.health?state.workers:0);i++) {
      const ant=state.ants?.[i]
      const scale=.89+.06*((ant?.id??i)%4)
      const pose=brood.steer(i,workerAt(state,i,time),scale)
      const {p,vector,turn,walking,returning,load,speed,interacting,job,inspecting=0}=pose
      bounds.center.set(...p)
      if(camera && !frustum.intersectsSphere(bounds) && !inspecting && load!=='brood')continue
      const pixels=camera?height*camera.projectionMatrix.elements[5]*scale/(2*camera.position.distanceTo(bounds.center)):Infinity
      const distant=pixels<44
      const body=distant?small:bodies
      const washing=interacting && (job==='clean'||job==='groom'||job==='dig')
      const contact=interacting && (job==='share'||job==='touch'||job==='queen')
      const probing=!walking && job==='search'
      const phaseTime=seconds*(job==='rest' && state.season?.resting && !state.preview ? .035 : probing?8:washing?10:job==='rest'?1.7:5)+(ant?.id??i)
      const lean=pose.lean??(contact?.042*Math.sin(phaseTime):washing?.025*Math.sin(phaseTime):0)
      root.position.set(...p)
      const [x,y,z]=vector
      root.rotation.set(0,-Math.atan2(z,x),Math.atan2(y,Math.hypot(x,z)),'YZX')
      root.rotateY((!ant&&returning?Math.PI:0)+turn*Math.PI+(probing?.24*Math.sin(phaseTime*.55):0))
      // Support the body along its heading. A vertical tunnel has no floor
      // beneath the feet, so keep its climb independent of the next storey.
      if(p[1]<0 && inspecting<1){
        const along=part.position.set(.48*scale,0,0).applyQuaternion(root.quaternion)
        let gap=.85
        for(const d of [-1.25,-.75,0,.75,1.25]){
          const level=p[1]+d*along.y
          const bed=brood.floor(p[0]+d*along.x,p[2]+d*along.z-.25,level,1)
          gap=Math.min(gap,level-bed)
        }
        const weight=Math.max(0,1-Math.abs(along.y)/(.4*scale))
        root.position.y-=Math.max(0,gap-.045)*weight*(1-inspecting)
      }
      if(lean && !inspecting)root.translateX(lean)
      root.scale.setScalar(scale)
      root.updateMatrix()
      if(inspecting>.5)brood.footprint(p[0],p[2],-Math.atan2(z,x),1.7*scale,.96*scale,null,p[1])
      else oval(shade,0,.026,0,1,1,1)
      const step=seconds*speed*2.35+i*4
      const h=.248+(walking?.013*Math.sin(2*step):0)
      const fullness=load==='sugar'?1.17:1+.069*(ant?.crop||0)
      oval(body,-.41,h+.03,0,.28*fullness,.181*fullness,.17*fullness)
      oval(body,-.126,h,0,.065,.09,.08)
      oval(body,.087,h,0,.18,.135,.12)
      oval(body,.401,h-.016+lean,0,.178,.155,.16)
      if(load==='protein') oval(loads,.59,h-.072,0,.092,.063,.071)
      if(load==='brood')brood.cargo(root.matrix,h)
      if(pose.feeding && inspecting>.9)oval(loads,.656,h-.086+lean,0,.038,.033,.036)
      if(load==='waste')oval(refuse,.65,h-.034,0,.165,.105,.122)
      if(distant){
        // Below 44 pixels per scene unit the eyes and joint tips are subpixel.
        for(const d of [-1,1]){
          bone(.46,h,.08*d,.85,h+.08*Math.sin(phaseTime+d),.26*d,.027,fine)
          for(let k=-1;k<=1;k++){
            const offset=walking?.123*Math.cos(step+k*Math.PI)*d:0
            bone(.05+k*.09,h,.04*d,k*.22,.315,.29*d,.035,fine)
            bone(k*.22,.315,.29*d,k*.52+offset,.025,.5*d,.027,fine)
          }
        }
        continue
      }
      for (const d of [-1,1]) {
        oval(eyes,.456,h+.028+lean,.139*d,.047,.05,.028)
        const lift=(job==='rest'?.033:.12)*Math.sin(phaseTime+d)+lean
        const pinch=.053+.021*Math.sin(phaseTime)*inspecting
        bone(.52,h-.072+lean,.096*d,.626,h-.083+lean,(pinch+.02)*d,.029)
        bone(.626,h-.083+lean,(pinch+.02)*d,.672,h-.089+lean,pinch*.45*d,.019)
        bone(.48,h+.03+lean,.075*d,.68,h+.17+lift,.19*d,.018)
        const tip=(.31-.16*inspecting+.105*Math.cos(phaseTime+d))*d
        bone(.68,h+.17+lift,.19*d,washing?.58:.89,h+.036+lift-.108*inspecting,tip,.014)
        bone(washing?.58:.89,h+.036+lift-.108*inspecting,tip,washing?.55:.932,h+.02+lift-.12*inspecting,tip*1.04,.012)
        for(let k=-1;k<=1;k++) {
          const phase=step+k*Math.PI+(d===1?Math.PI:0)
          const swing=walking?Math.cos(phase)*.133:0
          const raise=walking?Math.max(0,Math.sin(phase))*.095:washing&&k===1?.15+.135*Math.sin(phaseTime+d):0
          const toe=k*.46+swing+(k===1?inspecting*(.1+.04*Math.sin(phaseTime+d)):0)
          const knee=k*.24+swing*.54
          bone(k*.105+.06,h-.06,.04*d,knee,.344,.29*d,.031)
          bone(knee,.344,.29*d,toe,.05+raise,.442*d,.023)
          bone(toe,.05+raise,.442*d,toe+k*.09,.016+raise,.49*d,.013)
        }
      }
    }
    for(const m of all){
      m.visible=!!m.count
      if(!m.count)continue
      m.instanceMatrix.clearUpdateRanges()
      m.instanceMatrix.addUpdateRange(0,16*m.count)
      m.instanceMatrix.needsUpdate=true
    }
  }
}
