const english=window.formicaLanguage==='en'
if(english){
  document.documentElement.lang='en'
  document.getElementById('wait').textContent='Building terrarium…'
}
const loaded=new Set()
window.textureFailed=name=>{document.getElementById('wait').textContent=(english?'Missing texture · ':'Textur fehlt · ')+name}
window.textureLoaded=name=>loaded.add(name)
window.didDraw=()=>{
  if(loaded.size!==3)return
  document.getElementById('wait').remove()
  window.didDraw=null
}
window.addEventListener('error',()=>{
  const wait=document.getElementById('wait')
  if(wait)wait.textContent=english?'Could not load the 3D scene.':'3D-Szene konnte nicht geladen werden.'
})
