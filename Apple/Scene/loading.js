const loaded=new Set()
window.textureFailed=name=>{document.getElementById('wait').textContent='Textur fehlt · '+name}
window.textureLoaded=name=>loaded.add(name)
window.didDraw=()=>{
  if(loaded.size!==3)return
  document.getElementById('wait').remove()
  window.didDraw=null
}
window.addEventListener('error',()=>{
  const wait=document.getElementById('wait')
  if(wait)wait.textContent='3D-Szene konnte nicht geladen werden.'
})
