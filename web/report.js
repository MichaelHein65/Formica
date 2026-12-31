import {language,t,num} from './i18n.js'
import {names} from './trails.js'
import {hour,experiment,exportData,total,months} from './analysis.js'

const fmt=(t,short=false)=>{
  const d=new Date(t+hour).toISOString()
  return (short?'':language==='en'?d.slice(5,10)+' ':d.slice(8,10)+'.'+d.slice(5,7)+'. ')+d.slice(11,16)
}

const labels={drop:'Tropfen angeboten',first:'Erstablage',move:'Umlagerung',mist:'Nest befeuchtet',water:'Tränke gefüllt',feed:'Schale gefüllt',
  egg:'Ei gelegt',larva:'Larve geschlüpft',pupa:'Verpuppt',hatch:'Arbeiterin geschlüpft'}
const stage=['Ei','Larve','Puppe']
const quantity=(n,one,many)=>n+' '+(n===1?one:many)
const options=(list,value)=>list.map(([k,v])=>'<option value="'+k+'" '+(String(k)===String(value)?'selected':'')+'>'+v+'</option>').join('')
let colony,previous,data,error,loading,unsafe,center=0,rooms=['eggRoom','pupae'],cursor,selection
export function visit(s){
  if(!s.started || !s.observations || document.hidden || colony===s.start)return
  colony=s.start
  selection=undefined
  data=error=cursor=undefined
  center=0
  rooms=['eggRoom','pupae']
  const key='formica.visit.'+colony
  previous=Number(localStorage.getItem(key))||null
  localStorage.setItem(key,String(s.time))
}
export async function fetchReport(refresh){
  if(loading)return
  const id=colony
  loading=true
  error=null
  try{
    const response=await fetch('/api/observations',{signal:AbortSignal.timeout(15000)})
    const {archive,archiveSaved}=await response.json()
    if(!response.ok || archive?.start!==id)throw Error()
    if(id===colony){data=archive;unsafe=!archiveSaved}
  }catch{error='Messreihe derzeit nicht erreichbar.'}
  finally{loading=false;refresh()}
}
function overview(a){
  const floor=a.samples[0].at
  const since=Math.max(previous??a.until-12*hour,floor)
  const rows=a.events.filter(e=>e.at>since || since===floor && !previous && e.at===floor)
  const count=type=>rows.filter(e=>e.type===type).length
  const delta=a.samples.find(r=>r.at>=since),last=a.samples.at(-1)
  const vital=['egg','larva','pupa','hatch'].map(k=>[k,total(rows.filter(e=>e.type===k))]).filter(([,n])=>n)
  const lastMove=rows.findLast(e=>e.type==='move' || e.type==='first')
  const current=lastMove && a.lives[lastMove.laid] && !a.lives[lastMove.laid].ids.length
  return '<p>'+(previous?t('Letzter Besuch am')+' '+fmt(previous):t('Erster Besuch · bis zu 12 Stunden Rückblick'))+' '+t('MEZ')+'</p>'+
    (previous && previous<floor?'<p class="gap">'+t('Lücke bis')+' '+fmt(floor)+' · '+t('nur der erfasste Teil wird gezeigt.')+'</p>':'')+
    '<section class="summary"><strong>'+(a.until<=since?t('Noch kein Zeitverlauf'):count('move')===1?t('Eine Umlagerung'):count('move')?count('move')+' '+t('Umlagerungen'):t('Keine Umlagerung'))+'</strong>'+
    '<p>'+quantity(count('first'),t('Erstablage'),t('Erstablagen'))+' · '+quantity(count('mist'),t('Befeuchtung'),t('Befeuchtungen'))+'</p>'+
    (lastMove?'<p>'+fmt(lastMove.at)+' · '+t('Nr.')+' '+lastMove.id+' '+t('brachte')+' '+(lastMove.count===1?[t('ein Ei'),t('eine Larve'),t('eine Puppe')][lastMove.stage]:t('ein Gelege'))+' '+t('in die')+' '+t(names[lastMove.dest])+'.</p>'+
      (current?'<button class="jump" data-egg="'+lastMove.laid+'">'+t('Jetzt ansehen und vormerken →')+'</button>':''):'')+
    (vital.length?'<p>'+vital.map(([k,n])=>t(labels[k])+' × '+n).join(' · ')+'</p>':'')+
    (delta && delta!==last?'<p>'+fmt(delta.at)+' – '+fmt(last.at)+'<br>'+t('Wasser')+' '+num(delta.water)+' → '+num(last.water)+' % · '+t('Körperreserve')+' '+num(last.fat)+' %<br>'+quantity(last.deliveries-delta.deliveries,t('Lieferung'),t('Lieferungen'))+' '+t('ins Nest')+'</p>':'')+'</section>'
}
function windows(pair){
  return pair.map((w,i)=>'<p><b>'+(i?t('Danach'):t('Davor'))+'</b> · '+(w.incomplete?t('Zeitraum unvollständig'):
    (w.n?w.moved+' '+t('von')+' '+w.n+' ('+Math.round(100*w.moved/w.n)+' %) · '+quantity(w.moves,t('Transport'),t('Transporte'))+', '+t('davon')+' '+w.repeat+' '+t('erneut'):t('Zu Beginn keine Brut'))+
    ' · '+quantity(w.first,t('Erstablage'),t('Erstablagen'))+(w.other?' · '+t('weitere Befeuchtung'):''))+'</p>').join('')
}
function graph(a){
  const mists=a.events.filter(e=>e.type==='mist').reverse()
  if(center && !mists.some(e=>e.at===center))center=0
  const hi=center?center+6*hour:a.until,lo=hi-12*hour
  const rows=a.samples.filter(r=>r.at>=lo && r.at<=hi)
  const events=a.events.filter(e=>e.at>=lo && e.at<=hi)
  const available=Object.keys(a.samples.at(-1).rooms).map(k=>[k,t(names[k])])
  const select=(key,list,v,label)=>'<select aria-label="'+label+'" data-report="'+key+'">'+options(list,v)+'</select>'
  let html='<h2>'+t('Kammerverlauf')+'</h2>'+select('center',[[0,t('Letzte 12 Stunden')],...mists.map(m=>[m.at,t('Befeuchtung')+' · '+fmt(m.at)])],center,t('Zeitfenster'))+
    '<section class="pair">'+rooms.map((k,i)=>select(i,available,k,t('Kammer')+' '+(i+1))).join('')+'</section>'
  if(rows.length){
    const vals=rows.flatMap(r=>rooms.map(k=>r.rooms[k]?.moisture).filter(Number.isFinite))
    const low=vals.length?Math.floor(Math.min(...vals))-1:0,high=vals.length?Math.ceil(Math.max(...vals))+1:100
    const x=t=>32+308*(t-lo)/(hi-lo),y=n=>112-96*(n-low)/(high-low)
    const idx=cursor==null?rows.length-1:Math.min(cursor,rows.length-1),current=rows[idx]
    html+='<svg class="plot" role="img" aria-label="'+t('Modellfeuchte in zwei Kammern')+'" viewBox="0 0 350 145">'+
      [high,(high+low)/2,low].map(n=>'<text x="0" y="'+(y(n)+4)+'">'+n+'</text><path d="M32 '+y(n)+'H340"/>').join('')+
      [lo,lo+6*hour,hi].map(t=>'<text text-anchor="middle" x="'+(x(t)-8)+'" y="137">'+fmt(t,true)+'</text>').join('')+
      events.filter(e=>['move','first','mist'].includes(e.type)).map(e=>'<path class="'+e.type+'" d="M'+x(e.at)+' 10V115"/>').join('')+
      rooms.map((k,i)=>'<polyline class="line'+i+'" points="'+rows.filter(r=>r.rooms[k]).map(r=>x(r.at)+','+y(r.rooms[k].moisture)).join(' ')+'"/>').join('')+
      '<path style="stroke:white" d="M'+x(current.at)+' 10V115"/></svg>'+
      '<small>'+t('Feuchtepunkte')+' · <em>'+t('Blau')+'</em> '+t('Pflege')+' · <i>'+t('Rosa')+'</i> '+t('Transport')+' · '+t('gestrichelt Erstablage')+'</small>'+
      '<input type="range" min="0" max="'+(rows.length-1)+'" value="'+idx+'" aria-label="'+t('Messzeit')+'" data-report="cursor">'+
      '<p>'+fmt(current.at)+' '+t('MEZ')+' · '+t('Eier')+' / '+t('Larven')+' / '+t('Puppen')+'</p>'+
      rooms.map((k,i)=>{const c=current.rooms[k];return '<button class="reading line'+i+'" data-room="'+k+'">'+t(names[k])+'<span>'+(c?num(c.temp)+' °C · '+num(c.moisture)+' '+t('Pkt.')+' · '+c.brood.join('/'):t('Noch geschlossen'))+'</span></button>'}).join('')
  }
  if(lo<a.samples[0].at || hi>a.until)html+='<p class="gap">'+t('Nur ein Teil des Fensters ist erfasst.')+'</p>'
  if(center){
    const r=experiment(a,center)
    html+='<h3>'+t('Je sechs Stunden')+'</h3><p>'+t('Anteil der anfangs vorhandenen Brut mit Ortswechsel')+'</p>'+windows(r.windows)+
      (r.control?'<h3>'+t('Ohne Befeuchtung')+' · '+fmt(r.control.at)+'</h3>'+windows(r.control.windows):'<p>'+t('Kein vollständiger Vergleichstag ohne Befeuchtung.')+'</p>')+
      '<p>'+t('Ein zeitlicher Zusammenhang belegt keine Ursache. Tagesgang, Belegung und Stadium wirken mit.')+'</p>'
  }
  html+='<h3>'+t('Ereignisse im Zeitfenster')+'</h3><section class="timeline">'+(events.slice().reverse().map(e=>{
    const room=c=>num(c.temp)+' °C · '+num(c.moisture)+' '+t('Pkt.')+' · '+c.brood.join('/')
    const label=fmt(e.at,true)+' · '+t(labels[e.type])
    if(!e.dest)return '<p>'+label+(e.room?' · '+t(names[e.room]):'')+'</p>'
    return '<details id="move-'+e.at+'"><summary>'+label+' · '+t('Nr.')+' '+e.id+'</summary><p>'+t(stage[e.stage])+' · '+t(names[e.source])+' → '+t(names[e.dest])+'</p>'+
      (e.origin?'<p>'+(e.type==='first'?'':t('Vorteil ab')+' '+fmt(e.since,true)+' · ')+t('Auftrag')+' '+fmt(e.decision,true)+' · '+t(e.reason)+'<br>'+room(e.origin)+'<br>'+room(e.target)+'</p>':'<p>'+t('Auftrag nicht erfasst.')+'</p>')+
      '<p>'+t('Abgesetzt um')+' '+fmt(e.drop,true)+' · '+t('vor Verbuchung')+'<br>'+room(e.beforeDrop.origin)+'<br>'+room(e.beforeDrop.target)+'</p><button data-room="'+e.dest+'">'+t('Ziel jetzt ansehen →')+'</button></details>'
  }).join('')||'<p>'+t('Keine Ereignisse erfasst.')+'</p>')+'</section>'
  return html+'<p>'+t('Für reguläre Wechsel verlangt das Modell mindestens 15 Minuten Vorteil. Feuchtepunkte sind Modellwerte. Kammern öffnen die heutige Ansicht.')+'</p>'
}
export function reportPanel(s){
  return '<article id="report"><div class="overline">'+t('Beobachtungen')+' · '+t('MEZ')+'</div><h1>'+t('Morgenbericht')+'</h1>'+
    (error?'<p class="gap">'+t(error)+'</p>':'')+
    (data?(unsafe?'<p class="gap">'+t('Archiv nur im Speicher.')+'</p>':'')+overview(data)+biography(data,s)+sources(data)+annual(data)+graph(data)+
      '<button class="primary secondary" data-report="download">'+t('Messdaten als JSON')+'</button><p>'+t('Stand')+' '+fmt(data.until)+' · '+data.model+'</p>':'')+
    '<button class="primary secondary" data-report="reload">'+(loading?t('Lädt …'):t('Bericht aktualisieren'))+'</button></article>'
}
export function reportAction(b,refresh){
  const k=b.dataset.report
  if(k==='download'){
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(exportData(data))],{type:'application/json'}))
    a.download='Formica-'+new Date(data.until).toISOString().slice(0,10)+'.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }else if(k==='reload')fetchReport(refresh)
  else if(k==='life')selection=b.value
  else if(k==='cursor')cursor=Number(b.value)
  else if(k==='center'){center=Number(b.value);cursor=undefined}
  else if(k==='0'||k==='1')rooms[Number(k)]=b.value
  refresh()
}

const pinKey=()=> 'formica.watch.'+colony
export function pin(laid){
  localStorage.setItem(pinKey(),String(laid))
  selection='b'+laid
}
function biography(a,s){
  const pinned=localStorage.getItem(pinKey())
  const lives=Object.values(a.lives)
  const choices=lives.map(l=>['b'+l.laid,(String(l.laid)===pinned?'★ ':'')+(l.count>1?t('Gelege')+' × '+l.count:t('Ei'))+' · '+fmt(l.laid)+(l.ids.length?' → '+t('Nr.')+' '+l.ids.join(', '):'')])
  for(const w of Object.values(a.workers))choices.push(['w'+w.id,t('Arbeiterin')+' '+w.id+(w.death?' †':'')])
  if(!choices.length)return ''
  if(!choices.some(([key])=>key===selection))selection=pinned && a.lives[pinned]?'b'+pinned:choices[0][0]
  const worker=selection.startsWith('w')?a.workers[selection.slice(1)]:null
  const life=worker?a.lives[worker.laid]:a.lives[selection.slice(1)]
  const workers=worker?[worker]:(life?.ids||[]).map(id=>a.workers[id]).filter(Boolean)
  const present=life && s.health && s.broodSites?.some(b=>b.laid===life.laid)
  const entry=(t,name)=>'<p>'+new Date(t+hour).getUTCFullYear()+' · '+fmt(t)+' · '+name+'</p>'
  return '<h2>'+t('Vom Ei zur Sammlerin')+'</h2><select data-report="life" aria-label="'+t('Lebenslauf')+'">'+options(choices,selection)+'</select>'+
    (pinned && !a.lives[pinned]?'<p class="gap">'+t('Vormerkung außerhalb der Aufzeichnung.')+'</p>':'')+
    (life?'<section class="timeline">'+(life.count>1?'<p>'+t('Gemeinsame Geschichte des Geleges bis zum Schlupf.')+'</p>':'')+entry(life.laid,t('Eiablage'))+
      (life.known>life.laid?entry(life.known,t('Aufzeichnung beginnt')+' · '+t(stage[life.initial])+' · '+t(names[life.room])):'')+
      (life.omitted?'<p>'+life.omitted+' '+t('ältere Wechsel ausgelassen')+'</p>':'')+
      life.steps.map(e=>entry(e.at,t(labels[e.type])+(e.room?' · '+t(names[e.room]):'')+(e.id?' · '+t('Nr.')+' '+e.id:''))).join('')+'</section>':'')+
    (present?'<button class="primary secondary" data-egg="'+life.laid+'">★ '+t('Vormerken und im Nest zeigen')+'</button>':'')+
    workers.map(w=>'<h3>'+t('Arbeiterin')+' '+w.id+'</h3>'+
      (w.laid==null?entry(w.entered??w.known,w.entered!=null?t('Einzug · Alter unbekannt'):t('Beginn der Aufzeichnung · Vorgeschichte offen')):'')+
      [['care',t('Erste beobachtete Brutpflege')],['outside',t('Erster beobachteter Ausflug')],['death',t('Gestorben')]].filter(([k])=>w[k]!=null).sort(([k],[j])=>w[k]-w[j]).map(([k,label])=>entry(w[k],label)).join('')+
      (s.health && s.ants?.some(ant=>ant.id===w.id)?'<button class="primary secondary" data-ant="'+w.id+'">' + t('Nr. {0} jetzt folgen',w.id) + '</button>':'')).join('')
}

function sources(a){
  const rows=(a.deliveries||[]).filter(r=>r.kind==='sugar')
  if(!rows.length)return ''
  const last=new Map(),switched=[]
  for(const r of rows){
    if(last.has(r.id) && last.get(r.id)!==r.source)switched.push(r)
    last.set(r.id,r.source)
  }
  return '<details id="choices"><summary>'+t('Futterwege')+' · '+quantity(rows.length,t('Zuckerlieferung'),t('Zuckerlieferungen'))+'</summary>'+
    '<p>'+t('Zucker unter den letzten {0} Lieferungen seit Beginn der Aufzeichnung. Markierung laut Rückwegplan.',a.deliveries.length)+'</p>'+
    ['sap','cliff'].map(key=>{
      const visits=rows.filter(r=>r.source===key)
      return '<p>'+(key==='sap'?t('Schale'):t('Moos'))+' · '+quantity(visits.length,t('Lieferung'),t('Lieferungen'))+' · '+num(visits.reduce((n,r)=>n+r.amount,0))+' '+t('Portionen')+' · '+visits.filter(r=>r.mark>0).length+' '+t('markiert')+'</p>'
    }).join('')+'<p>'+switched.length+' '+t('Quellenwechsel derselben Sammlerin bei aufeinanderfolgenden Zuckerlieferungen')+'</p>'+
    switched.slice(-5).reverse().map(r=>'<p>'+fmt(r.at)+' · '+t('Nr.')+' '+r.id+' → '+(r.source==='cliff'?t('Moos'):t('Schale'))+'</p>').join('')+'</details>'
}

function annual(a){
  const title={winter:'Winter',spring:t('Frühling'),summer:t('Sommer'),autumn:t('Herbst'),prepare:t('Vorbereitung'),build:t('Kolonieaufbau'),cooling:t('Abkühlung')}
  const date=at=>at?(language==='en'?new Date(at+hour).toISOString().slice(0,10)+' · '+fmt(at,true):fmt(at).replace(' ',' '+new Date(at+hour).getUTCFullYear()+' · ')):t('offen')
  const winters=a.winters.slice().reverse().map(w=>'<h3>'+t('Ruhe')+' · '+date(w.begin)+' – '+date(w.end)+'</h3>'+
    (w.begin?'':'<p>'+t('Schon bei Messbeginn in Ruhe.')+'</p>')+
    '<p>'+t('Wasserverbrauch')+' '+num(w.used)+' '+t('Pkt.')+' · '+t('Körperreserve')+' '+num(w.initialFat)+' → '+num(w.endFat??a.samples.at(-1).fat)+' %</p>'+
    '<p>'+t('Erster Ausflug danach')+' · '+date(w.outside)+(w.id?' · '+t('Nr.')+' '+w.id:'')+'<br>'+t('Erstes Ei danach')+' · '+date(w.firstEgg)+'</p>').join('')
  const list=months(a).reverse()
  return '<details id="annual"><summary>'+t('Jahresvergleich')+' · '+quantity(list.length,t('Monat'),t('Monate'))+'</summary>'+
    (winters||'<p>'+t('Noch keine Ruhephase erfasst.')+'</p>')+
    '<p>'+t('Kalender und Koloniephase können abweichen. Die Ruhe beginnt bei ausbleibender Aktivität nach der Temperaturregel. Die erste und letzte Monatsreihe können unvollständig sein.')+'</p>'+
    '<section class="timeline">'+list.map(m=>'<h3>'+m.date+' · '+quantity(m.days,t('erfasster Tag'),t('erfasste Tage'))+'</h3>'+
    '<p>'+t('Kalender')+' · '+title[m.calendar]+'<br>'+t('Kolonie')+' · '+m.phases.map(k=>title[k]).join(' → ')+'<br>'+t('Wasserverbrauch')+' '+num(m.used)+' '+t('Pkt.')+
    (m.at?'<br>Reserve '+num(m.initialFat)+' → '+num(m.fat)+' %<br>'+t('Brut am')+' '+fmt(m.at)+' · '+(m.occupied.map(k=>t(names[k])).join(', ')||t('keine')):'')+
    '<br>'+t('Letztes Ei im Monat')+' · '+date(m.lastEgg)+'</p>').join('')+'</section></details>'
}
