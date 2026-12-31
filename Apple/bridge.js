import {setLanguage,t} from '../web/i18n.js'
import {localizeScene,sync,focus,watchEgg,setPreview} from '../web/scene.js'
window.setLanguage=code=>{
  setLanguage(code)
  localizeScene()
  document.querySelector('#marker')?.setAttribute('aria-label',t('Königin ansehen'))
  const wait=document.getElementById('wait')
  if(wait)wait.textContent=t('Terrarium wird aufgebaut …')
}
window.setLanguage(window.formicaLanguage)
const send=v=>window.webkit.messageHandlers.formica.postMessage(v)
document.querySelector('#marker').onclick=()=>focus('nest')
document.querySelector('#scene').addEventListener('watch-egg',e=>{watchEgg(e.detail);send(String(e.detail))})
window.applyState=s=>sync(s)
window.aim=(key,id)=>{
  if(key==='egg')return watchEgg(Number(id))
  if(key==='stage'){
    focus('nursery')
    return document.querySelector('[data-stage="'+id+'"]').click()
  }
  if(key==='preview'){
    setPreview(id!=='off',id==='250')
    return focus('wald')
  }
  if(['orbit','plus','minus','trails','scale'].includes(key))return document.getElementById(key).click()
  focus(key,key==='follow'&&id?Number(id):id||undefined)
}
if(!document.querySelector('canvas'))document.getElementById('wait').remove(); send(document.querySelector('canvas')?'ready':'noWebGL')
