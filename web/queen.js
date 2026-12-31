import * as T from './three.module.js'

export function createQueen(scene, position) {
  const group = (parent,x=0,y=0,z=0) => {
    const g = new T.Group()
    g.position.set(x,y,z)
    parent.add(g)
    return g
  }
  const ant = group(scene, ...position)
  ant.position.y+=.735
  ant.scale.setScalar(.54)
  ant.rotation.y = .16
  const head = group(ant, -1.73, -.05)
  const rear = group(ant, .56, .01)
  const grain = new Uint8Array(256*256)
  crypto.getRandomValues(grain.subarray(0, 65536))
  const bump = new T.DataTexture(grain,256,256,T.RedFormat)
  bump.wrapS = bump.wrapT = T.RepeatWrapping
  bump.repeat.set(3,2)
  bump.needsUpdate = true
  const shell = new T.MeshStandardMaterial({ color:0x211c1a, roughness:.46, bumpMap:bump, bumpScale:.042 })
  const joint = new T.MeshStandardMaterial({ color:0x412319,roughness:.43 })
  const eye = new T.MeshStandardMaterial({ color:0x0d0b09,roughness:.24 })
  const sphere = new T.SphereGeometry(1,48,32)
  function oval(parent,mat,x,y,z,a,b,c,rot=0) {
    const mesh = new T.Mesh(sphere,mat)
    mesh.position.set(x,y,z)
    mesh.scale.set(a,b,c)
    mesh.rotation.z = rot
    parent.add(mesh)
    return mesh
  }
  const v = arr => new T.Vector3(...arr)
  function segment(parent,a,b,r1,r2,mat=joint) {
    const delta = v(b).sub(v(a))
    const part = new T.Mesh(new T.CylinderGeometry(r2,r1,delta.length(),10),mat)
    part.position.copy(v(a).add(v(b)).multiplyScalar(.5))
    part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())
    parent.add(part)
  }
  // Head, mandibles, eyes and paired, elbowed antennae.
  oval(head,shell,-.54,-.22,0,.70,.57,.53,.62)
  const feelers = [], jaws = []
  for (const d of [-1,1]) {
    oval(head,eye,-.64,-.14,d*.474,.17,.19,.075,.52)
    jaws.push(oval(head,joint,-1.035,-.66,d*.165,.274,.098,.105,.76))
    const stem = group(head,-.94,-.12,.26*d)
    segment(stem,[0,0,0],[-.81,.37,.31*d],.035,.056)
    const tip = group(stem,-.81,.37,.31*d)
    for (let j=0;j<11;j++) {
      const pt = n => [-.087*n,-.045*n-.004*n*n,.025*n*d]
      segment(tip,pt(j),pt(j+1),.027,.04)
    }
    feelers.push({stem,tip,d})
  }
  oval(ant,shell,-.81,.23,0,1.055,.832,.71,.08)
  oval(ant,shell,-.015,.13,0,.49,.59,.56,.14)
  oval(ant,shell,.61,.025,0,.228,.292,.24,-.17)
  for(const d of [-1,1]) oval(ant,joint,-.47,.38,.675*d,.18,.054,.032,-.21)
  // Abdominal plates following a common ellipsoid, with thin seams.
  const plates = [0,.98,1.38,1.79,2.13,2.5,Math.PI]
  for(let j=1;j<plates.length;j++) {
    const geo = new T.SphereGeometry(1,56,28,0,Math.PI*2,plates[j-1],plates[j]-plates[j-1]-.009)
    geo.rotateZ(Math.PI/2)
    const plate = new T.Mesh(geo,shell)
    plate.position.set(1.69,.06,0)
    plate.scale.set(1.53,.975,.961)
    rear.add(plate)
  }
  oval(rear,joint,1.69,.06,0,1.49,.94,.93)
  // Coxa, femur, tibia and tarsus. Opposite feet are staggered in depth.
  const legs=[]
  for(const d of [-1,1]) {
    for(let i=0;i<3;i++) {
      const leg = group(ant,-1.32+i*.53,-.23,d*.32)
      const foot = [-1.17,.57,2.22][i] + .3*d
      const points=[[0,0,0],[.04,-.34,.27*d],[foot*.42,.23+.08*i,.7*d],
        [foot,-.95,1.11*d],[foot+(i===0?-.2:.22),-.99,1.19*d],[foot+(i===0?-.33:.36),-1,1.26*d]]
      for(let j=0;j<5;j++) {
        const radius=[.082,.095,.063,.032,.026][j]
        segment(leg,points[j],points[j+1],radius,radius*.6)
        oval(leg,joint,...points[j],radius,radius,radius)
      }
      legs.push(leg)
    }
  }
  // Sparse golden setae on the chitin, sampled on the same ellipsoids.
  function setae(parent,center,radii,n) {
    const points=[]
    for(let i=0;i<n;i++) {
      const y=2*(i+.5)/n-1
      const w=Math.sqrt(1-y*y), a=i*2.39996323
      const normal=new T.Vector3(w*Math.cos(a),y,w*Math.sin(a))
      const pos=normal.clone().multiply(v(radii)).add(v(center))
      const end=pos.clone().addScaledVector(normal,.025+.045*Math.random())
      end.x+=.035
      points.push(pos,end)
    }
    const geo=new T.BufferGeometry().setFromPoints(points)
    parent.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:0xe9b572,transparent:true,opacity:.32})))
  }
  setae(rear,[1.69,.06,0],[1.53,.975,.961],710)
  setae(ant,[-.81,.23,0],[1.055,.832,.71],390)
  setae(head,[-.54,-.22,0],[.67,.57,.53],220)
  // Keep the animated silhouette at overview scale without rendering individual
  // hairs, knee caps or the inner surfaces of the abdominal plates.
  const compact=new T.SphereGeometry(1,12,8),parts=[]
  ant.traverse(m=>{
    if(m.isLineSegments || m.isMesh && m.geometry===sphere && m.scale.x<.11)
      parts.push({m,hide:true})
    else if(m.isMesh && m.geometry===sphere)
      parts.push({m,original:sphere,low:compact})
    else if(m.isMesh && m.parent===rear){
      const p=m.geometry.parameters
      const low=new T.SphereGeometry(1,14,4,0,Math.PI*2,p.thetaStart,p.thetaLength)
      parts.push({m,original:m.geometry,low:low.rotateZ(Math.PI/2)})
    }
  })
  let far=false
  return (t,alive,camera,resting) => {
    if(resting)t*=.018
    const reduce=!!camera && camera.position.distanceTo(ant.position)>47
    if(reduce!==far){
      for(const {m,hide,low,original} of parts){
        if(hide)m.visible=!reduce
        else m.geometry=reduce?low:original
      }
      far=reduce
    }
    ant.visible=alive
    head.rotation.z=.065*Math.sin(t*1.6)+.055*Math.cos(t*.8)
    rear.rotation.z=-.048+.025*Math.sin(t*2.7)
    for(const {stem,tip,d} of feelers) {
      stem.rotation.z=.3*Math.sin(t*2+d)+.18*Math.cos(t*3.1-d)
      stem.rotation.y=.27*Math.sin(t*1.6+d)
      tip.rotation.z=.35*Math.sin(t*3.4+d)
    }
    jaws[0].rotation.y=.1+.09*Math.sin(t*5)
    for (const [i,leg] of legs.entries()) {
      leg.rotation.y=.12*Math.sin(t*3+i)*Math.pow(Math.max(0,Math.cos(t*.7+i)),18)
    }

  }
}
