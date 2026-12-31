import * as T from './three.module.js'

// Cache only the fixed terrain while the camera stands still. Replaying its
// depth keeps the living geometry in front of, behind and inside the soil.
// Every pan, zoom and tracking shot renders the whole scene in perspective.
export function createFrame(renderer,scene,camera){
  const size=new T.Vector2()
  const layer=new T.Scene()
  const target=new T.WebGLRenderTarget(1,1,{
    samples:4,depthTexture:new T.DepthTexture(1,1),colorSpace:T.SRGBColorSpace
  })
  const mat=new T.ShaderMaterial({
    uniforms:{ground:{value:target.texture},depth:{value:target.depthTexture}},
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      uniform sampler2D ground;
      uniform sampler2D depth;
      void main(){
        ivec2 pixel=ivec2(gl_FragCoord.xy);
        gl_FragDepth=texelFetch(depth,pixel,0).x;
        gl_FragColor=texelFetch(ground,pixel,0);
        #include <colorspace_fragment>
      }`
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  quad.frustumCulled=false
  layer.add(quad)
  const projection=new T.Matrix4(),pose=new T.Matrix4()
  let cached=false,stable=0,revision=-1
  renderer.getContext().canvas.addEventListener('webglcontextrestored',()=>{cached=false;stable=0})
  return ()=>{
    renderer.getDrawingBufferSize(size)
    const changed=revision!==scene.userData.revision
    if(changed){
      revision=scene.userData.revision
      renderer.shadowMap.needsUpdate=true
    }
    const moved=camera.matrixWorld.elements.some((x,i)=>Math.abs(x-pose.elements[i])>1e-5)
    if(changed || moved || !projection.equals(camera.projectionMatrix) ||
       target.width!==size.x || target.height!==size.y){
      stable=0
      cached=false
      pose.copy(camera.matrixWorld)
      projection.copy(camera.projectionMatrix)
      target.setSize(size.x,size.y)
    }
    if(++stable<4){
      camera.layers.mask=3
      renderer.render(scene,camera)
      return
    }
    if(!cached){
      camera.layers.set(1)
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
      renderer.setRenderTarget(null)
      cached=true
    }
    camera.layers.set(0)
    renderer.render(layer,camera)
    const background=scene.background
    scene.background=null
    renderer.autoClear=false
    renderer.render(scene,camera)
    renderer.autoClear=true
    scene.background=background
    camera.layers.mask=3
  }
}
