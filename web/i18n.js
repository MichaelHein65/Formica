import english from './en.js'

export let language='de'
export let locale='de-DE'
export function setLanguage(code){
  language=code==='en'?'en':'de'
  locale=language==='en'?'en-GB':'de-DE'
  if(typeof document!=='undefined') document.documentElement.lang=language
}
export function t(source,...args){
  const text=language==='en' && Object.hasOwn(english,source)?english[source]:source
  return args.length ? text.replace(/\{(\d+)\}/g,(_,i)=>args[i]) : text
}
export const num=n=>language==='en'?n.toFixed(1):n.toFixed(1).replace('.',',')

// The server and stored journal remain language-neutral to the clients.
// Older saves contain complete German sentences, including a few variable parts.
export function message(text){
  if(language!=='en'||!text)return text
  const move=/^(Brut umgelagert|Erstmals erkundet) · ([^()]+?)(?: \((.+)\))?\.$/.exec(text)
  if(move)return t(move[1])+' · '+t(move[2])+(move[3]?' ('+t(move[3])+')':'')+'.'
  const group=/^(\d+) (Arbeiterinnen sind geschlüpft\.)$/.exec(text)
  return group?group[1]+' '+t(group[2]):t(text)
}
