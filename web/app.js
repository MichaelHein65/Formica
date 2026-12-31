import {dropCapacity} from './sources.js'
import {pin,visit,fetchReport,reportPanel,reportAction} from './report.js'
import {moduleActions,tanks,galleries,digWork,dugSegments} from './modules.js'
import { watchEgg, show, sync, focus, setPreview } from './scene.js'
import { labels, workerAt, names } from './trails.js'
const $ = q=>document.querySelector(q)
const icon = name => '<i data-lucide="'+name+'"></i>'
const num = n=> n.toFixed(1).replace('.',',')
const row = (symbol,label,value)=>'<div class="row">'+icon(symbol)+label+'<b>'+value+'</b></div>'
const button = (cmd,label,symbol='arrow-right',secondary=false)=>
  '<button class="primary '+(secondary?'secondary':'')+'" data-cmd="'+cmd+'">'+label+icon(symbol)+'</button>'
const callout = (title,words,warn=false)=>'<div class="callout '+(warn?'warn':'')+'"><h3>'+
  icon(warn?'triangle-alert':'sprout')+title+'</h3><p>'+words+'</p></div>'
let boundary
let connected=false, storageFault=false, writing=false, confirmedAt=0
let s, tab='home', view='wald', pending=false, timer, offset=0
function notice(msg) {
  $('#toast').textContent=msg
  $('#toast').hidden=false
  clearTimeout(timer)
  timer=setTimeout(()=>$('#toast').hidden=true,3600)
}
const point = (location,label)=>'<button data-spot="'+location+'">'+icon('scan-search')+label+icon('chevron-right')+'</button>'
const locations={mist:'Nestzone',water:'Tränke',feed:'Futterstelle',nursery:'Brutkammer',nest:'Königin'}
const urgency=['','Heute prüfen','Pflege empfohlen','Dringend']
function duration(range) {
  if(!range)return 'Offen'
  const [low,high]=range
  if(high===0)return 'Jetzt'
  if(high<1)return 'Unter 1 Std.'
  const days=low>=48, unit=days?' Tage':' Std.', scale=days?24:1
  const a=Math.max(1,Math.round(low/scale)),b=Math.round(high/scale)
  return (a===b?'ca. '+a:a+'–'+b)+unit
}
const resources=[
  ['food','feed','Futterstelle','Füttern',25,'Leer'],
  ['moisture','mist','Nestfeuchte','Befeuchten',52,'Kritisch bei 38 %'],
  ['water','water','Tränke','Auffüllen',25,'Leer']
]
function advice() {
  if (!s.started) return ['Bereit zum Start','Eine Königin und 20 Arbeiterinnen ziehen ein. Die Zeit läuft auch bei geschlossenem Fenster weiter.']
  if (!s.health) return ['Kolonie erloschen',s.journal[0].message,true]
  const f=s.forecast
  if(!f)return ['Pflege','Verbrauchswerte werden geladen.']
  const first=f.alerts[0]
  if(first) return [urgency[first.level]+' · '+first.title,first.text,true]
  if(s.season?.resting)return ['Ruhe im Nest','Prüfe Wasser und Nestfeuchte regelmäßig. Die Kolonie lebt von ihren Körperreserven.']
  const [key,,name]=resources.filter(([k])=>f[k].due).sort(([a],[b])=>f[a].due[0]-f[b].due[0])[0]
  const when=duration(f[key].due).replace('ca. ','').replace('Tage','Tagen')
  return ['Gut versorgt','Prüfe als Nächstes die '+name+' in etwa '+when+'.']
}
function careHints() {
  if(!s.forecast?.alerts.length)return callout(...advice())
  return s.forecast.alerts.map(({title,text,level,spot})=>
    '<section class="care-hint level-'+level+'"><small>'+urgency[level]+'</small><h3>'+title+'</h3><p>'+text+'</p>'+
      point(spot,locations[spot]+' ansehen')+'</section>').join('')
}
function supplyPanel() {
  const last=s.lastMeal ? new Date(s.lastMeal).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'}) : 'Noch keine'
  return '<details id="supply"><summary>Futterverteilung</summary>'+
    '<p>Die Futterstelle enthält Zucker und Eiweiß. Die Arbeiterinnen speichern flüssige Nahrung im Kropf und geben sie von Mund zu Mund weiter.</p>'+
    '<div>Lieferungen ins Nest<b>'+s.deliveries+'</b></div>'+
    '<div>Fütterungen der Königin<b>'+s.meals+'</b></div>'+
    '<div>Letzte Fütterung<b>'+last+'</b></div>'+
    '<div>Eiweiß im Nest<b>'+(s.proteinAvailable?'Verfügbar':'Ausstehend')+'</b></div>'+
    '<p>Eiweiß dient der Eiablage und dem Wachstum der Larven. Es gehört nicht zum Zuckervorrat. Die Zähler gelten seit Einführung der Futterverteilung.</p></details>'
}
function stockRows() {
  return row('droplet','Zuckervorrat',num(s.cropPercent)+' %')+row('wheat','Sättigung der Königin',num(s.reserve)+' %')
}
function resourceRow([key,cmd,title,action,threshold]) {
  const value=s[key], projected=s.forecast?.[key]
  const enabled=s.started && (cmd==='mist'?value<=75:cmd==='water'?value<95:s.established && value<80)
  const level=s.forecast?.alerts.find(a=>a.spot===cmd)?.level||0
  let until=key==='food' && s.season?.resting?'Sammelpause':''
  if(projected?.due && value>threshold) until='Bis '+threshold+' % · '+duration(projected.due)
  else if(projected?.critical) until=projected.critical[1]===0?
    (cmd==='mist'?'Kritisch trocken':'Leer'):(cmd==='mist'?'Bis 38 %':'Bis leer')+' · '+duration(projected.critical)
  return '<section class="resource level-'+level+'"><div class="resource-title">'+
    '<button data-spot="'+cmd+'" title="'+locations[cmd]+' ansehen">'+icon('scan-search')+title+'</button>'+
    '<b>'+num(value)+' %</b></div>'+
    '<div class="gauge"><span style="width:'+value+'%"></span><i style="left:'+threshold+'%"></i></div>'+
    '<div class="resource-bottom"><span>'+until+'</span><button data-cmd="'+cmd+'" class="secondary" '+(enabled?'':'disabled')+'>'+action+'</button></div></section>'
}
function consumption() {
  const f=s.forecast
  if(!f)return ''
  const period=f.minutes<60?f.minutes+' Min.':Math.floor(f.minutes/60)+' Std.'
  return '<details id="consumption"><summary>Verbrauchsprognose</summary><p>'+
    (f.minutes?'Modell und Verbrauch der letzten '+period:'Startschätzung aus dem Koloniemodell.')+
    ' Die Spannen gelten ohne weitere Pflege. Die Markierung zeigt die Pflegeschwelle.</p>'+
    resources.map(([key,,name,,,limit])=>key==='food' && s.season?.resting?'<div>Futterschale<b>Sammelpause</b></div>':'<div>'+name+'<b>'+(f[key].rate?num(f[key].rate)+' Pkt./Tag':'Offen')+'</b></div>'+
      '<div>'+limit+'<b>'+duration(f[key].critical)+'</b></div>').join('')+
    '<p>Die Raten sind Prozentpunkte pro Tag. Beim Futter zählen auch die Vorräte im Nest und laufende Transporte. Die Schale leert sich in Schüben.</p></details>'
}
function carePanel() {
  const f=s.forecast
  const stock=s.season?.resting?'Keine Außenwege während der Ruhe. Körperreserve · '+num(s.season.reserves)+' %':f && s.cropPercent>0?'Ohne Nachschub reicht der Zucker im Nest noch '+(f.sugarHours<1?'weniger als eine Stunde.':'etwa '+Math.round(f.sugarHours)+' Std.'):

    (s.runs.some(run=>run.kind==='sugar')?'Zuckertransport geplant oder unterwegs.':'Kein Zucker im Nest eingelagert.')
  return '<div class="overline">Gesamtanlage</div><h1>Pflege</h1><p>Tag '+s.day+' · Zustand '+Math.ceil(s.health)+' %</p>'+
    '<div id="connection" role="status"></div>'+careHints()+
    '<div class="resources">'+resources.map(resourceRow).join('')+'</div>'+
    (s.observations?'<section class="module-link"><button data-spot="drop">'+icon('scan-search')+'Zuckertropfen am Moos</button>'+
      '<p>'+num(100*(s.drop||0)/dropCapacity)+' % · Zusätzlicher Zucker. Eiweiß gibt es nur in der Schale.</p>'+
      '<button class="primary secondary" data-cmd="drop" '+(s.drop?'disabled':'')+'>Tropfen anbieten</button></section>':'')+
    '<div class="reserves">'+stockRows()+
    row('sprout','Eiweiß für Larven',!s.stages[1]?'Keine Larven':s.season && !s.season.growth?'Diapause':s.proteinAvailable?'Verfügbar':'Fehlt')+
    '<p>'+stock+'</p></div>'+consumption()+supplyPanel()+
    (s.started?button('home','Zum Terrarium','arrow-left',true):button('start','Kolonie gründen'))
}
function logPanel() {
  return '<div class="overline">Gesamtanlage</div><h1>Tagebuch</h1><p>Entwicklung und Pflege</p><div class="entries">'+
    (s.journal.map(e=>'<section><small>Tag '+(Math.floor((e.at-s.start)/86400000)+1)+' · '+
      new Date(e.at).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})+'</small><p>'+e.message+'</p></section>').join('')||
      '<p>Mit der Gründung beginnt dein Tagebuch.</p>')+'</div>'+button('home','Zum Terrarium','arrow-left',true)
}
function activityPanel(){
  if(!s.activity || !s.health)return ''
  const mode={winter:'Winterruhe',hunger:'Nahrungssuche',new:'Neues Gebiet',fresh:'Futter entdeckt',refill:'Vorräte auffüllen',quiet:'Ruhephase',explore:'Erkundung',full:'Gut versorgt'}
  const l=s.activity
  let outside=0
  const list=s.ants.map((a,i)=>{
    const m=workerAt(s,i,s.now)
    if(m.p[1]>=0)outside++
    return '<button data-ant="'+a.id+'"><b>Nr. '+a.id+'</b><span>'+labels[m.job]+'</span>'+icon('scan-search')+'</button>'
  }).join('')
  return '<details id="activity"><summary>Aktivität · '+mode[l.phase]+'</summary>'+
    '<div>Außerhalb des Nests<b>'+outside+' von '+s.workers+'</b></div>'+
    '<div>Erkundete Orte<b>'+l.visited+'</b></div>'+
    '<div>Begegnungen<b>'+l.contacts+'</b></div><div>Futterübergaben untereinander<b>'+l.exchanges+'</b></div>'+
    '<div>Bruttransporte<b>'+l.moves+'</b></div><div>Abfalltransporte<b>'+l.dump+'</b></div>'+
    '<p>Wähle eine Arbeiterin zum Beobachten. Die Liste zeigt den letzten Serverstand.</p>'+
    '<section class="roster">'+list+'</section></details>'
}
function broodCounts(counts,includeEmpty=false){
  return counts.map((n,i)=>{
    const label=(n===1?['Ei','Larve','Puppe']:['Eier','Larven','Puppen'])[i]
    return n||includeEmpty?n+' '+label:''
  }).filter(Boolean).join(' · ')
}
function climatePanel(){
  if(!s.started || !s.health || !s.chambers)return ''
  const rows=Object.entries(s.chambers).map(([id,c])=>{
    const counts=[0,0,0]
    for(const b of s.broodSites||[]){
      const room=b.place==='pass'||b.place==='eggs'?'queen':b.place
      if(room===id)counts[b.stage]+=b.count
    }
    const brood=broodCounts(counts)
    return '<button data-room="'+id+'"><span>'+names[id]+
      (brood?'<small>'+brood+'</small>':'')+'</span><b>'+num(c.temp)+' °C</b><b>'+num(c.moisture)+' %</b>'+icon('chevron-right')+'</button>'
  })
  return '<details id="climate"><summary>Kammerklima</summary>'+
    '<p>Wähle eine Kammer, um sie im Nest anzusehen.</p>'+rows.join('')+
    '<p>Wasser erreicht die Kammern zeitversetzt. Die Arbeiterinnen wählen den Brutplatz nach Entwicklungsstadium, Temperatur, Feuchte und freiem Platz.</p></details>'
}
function modulePanel(){
  const {forest,heath}=s.modules
  const visit=(key,label)=>'<button data-spot="'+key+'">'+icon('scan-search')+label+'</button>'
  const room=(id,spot,cmd)=>{
    const wet=s.modules[id].moisture
    return '<section class="resource"><div class="resource-title">'+visit(spot,tanks[id].label)+'<b>'+num(wet)+' %</b></div>'+
      '<div class="gauge"><span style="width:'+wet+'%"></span></div>'+
      '<div class="resource-bottom"><span>'+(id==='forest'?'Nestfeuchte':'Bodenfeuchte')+'</span>'+
      '<button class="secondary" data-cmd="'+cmd+'" '+(wet>75?'disabled':'')+'>Befeuchten</button></div></section>'
  }
  const occupied=s.reservations>0
  const passage=heath.connected?'<section class="module-link">'+visit('eastTube','Übergang zur Heide')+
    '<p>'+(occupied?s.reservations+' Rückweg'+(s.reservations===1?'':'e')+' reserviert.':'Alle Wege frei.')+
    (heath.draining?' Neue Ausflüge pausieren.':'')+'</p>'+
    (occupied?(heath.draining?'':button('drain','Arena räumen','arrow-left',true)):button('detach','Heidearena abkoppeln','unlink',true))+
    (heath.draining?button('resume','Ausflüge zulassen','route',true):'')+'</section>':
    '<section class="module-link"><h3>Heidearena</h3><p>Erweitert die Wiesenarena um einen trockeneren Lebensraum mit zwei Rampen und einer Glasröhre.</p>'+
    button('attach','Heidearena ankoppeln','link')+'</section>'
  const work=galleries.map(g=>forest[g.chamber]/(g.points.length*digWork))
  const done=work.filter(n=>n===1).length
  const digging=work.find(n=>n>0 && n<1)
  return '<div class="overline">Anlage · '+(heath.connected?'3':'2')+' Becken</div><h1>Becken</h1>'+
    '<div id="connection" role="status"></div>'+room('forest','mist','mist')+climatePanel()+room('meadow','anlage','meadowMist')+
    (heath.connected?room('heath','heath','heathMist'):'')+passage+
    '<section class="module-link">'+visit('galleries','Grabgänge am Fenster')+
    '<p>'+(digging?'Kammer im Ausbau · '+Math.floor(100*digging)+' %':done?done+' zusätzliche Kammer'+(done===1?'':'n'):'Die Kolonie gräbt bei Platzbedarf selbstständig.')+'</p></section>'+
    point('spoil','Aushub · '+dugSegments(s)+' Abschnitte')+
    button('home','Zum Terrarium','arrow-left',true)
}
function seasonPanel(){
  const y=s.season
  if(!s.started||!s.health||!y)return ''
  const minutes=Math.round(y.daylight*60)
  const hours=Math.floor(minutes/60)+' h '+(minutes%60)+' min'
  if(y.phase==='build')return '<details id="season"><summary>'+icon('sprout')+y.label+
    '<span>'+hours+' Licht</span>'+icon('chevron-down')+'</summary>'+
    '<p>Das Nest bleibt diesen Winter warm. Bei guter Versorgung legt die Königin weiter Eier. Die Brut entwickelt sich in Echtzeit.</p>'+
    '<p>Ab August '+new Date(y.buildUntil).getUTCFullYear()+' bereitet sich die Kolonie auf die Winterruhe im November vor.</p></details>'
  const note={
    prepare:'Die Königin legt keine neuen Eier. Vor der Abkühlung können vorhandene Eier schlüpfen und Puppen ihre Entwicklung abschließen.',
    cooling:'Das Nest kühlt über drei Wochen ab. Die Larven ruhen, die Arbeiterinnen stellen ihre Ausflüge nach und nach ein.',
    winter:'Die Königin legt keine Eier. Larven überwintern mit ihrem bisherigen Entwicklungsstand. Die Erwärmung beginnt im April.',
    spring:y.resting?'Das Nest erwärmt sich. Die Arbeiterinnen warten noch auf wärmere Tage.':y.growth?'Larven wachsen wieder. Die Königin nimmt die Eiablage bei guter Versorgung wieder auf.':'Die ersten Sammlerinnen kommen ins Freie. Die Larven ruhen noch.',
    summer:y.storing?'Die Eiablage lässt nach. Die Kolonie baut Energiereserven für den Winter auf.':'Lange Tage und Wärme begünstigen Brutpflege und Erkundung.',
    autumn:'Die Eiablage pausiert. Die letzten Eier und Puppen entwickeln sich noch. Larven ruhen bis zum Frühjahr.'
  }[y.phase]
  const symbol=y.resting?'snowflake':y.phase==='spring'?'sprout':y.phase==='summer'?'sun':'leaf'
  return '<details id="season" class="'+(y.resting?'cold':'')+'"><summary>'+icon(symbol)+y.label+
    '<span>'+hours+' Licht</span>'+icon('chevron-down')+'</summary><p>'+note+'</p>'+
    '<div>Körperreserve<b>'+num(y.reserves)+' %</b></div>'+
    '<meter min="0" max="100" value="'+y.reserves+'" aria-label="Körperreserve"></meter>'+
    '<p>Das Terrarium folgt dem mitteleuropäischen Jahreslauf. Die Körperreserve wird vor dem Winter aus eingetragener Nahrung aufgebaut.</p></details>'
}
let expanded=false
function colonyPanel() {
  if(view==='preview')return '<div class="overline">Vorschau</div><h1>Große Kolonie</h1><p>'+(expanded?250:80)+' Arbeiterinnen · 50 Bruttiere</p><div class="rows">'+point('nest','Königin')+point('nursery','Brutkammer')+point('tube','Verbindungsröhre')+point('feed','Futterstelle')+'</div>'+
    (expanded?point('eastTube','Zweiter Übergang')+point('heath','Heidearena')+point('galleries','Grabgänge')+point('spoil','Aushub am Nesteingang'):'')+
    '<button class="primary secondary" id="growth">'+(expanded?'Zurück zu 80 Arbeiterinnen':'Ausbau mit 250 ansehen')+'</button>'+
    callout('Beispielanlage','Die eigene Kolonie läuft im Hintergrund weiter. Die Vorschau verändert den Spielstand nicht.')+button('home','Vorschau beenden','arrow-left')
  const count=s.stages.reduce((a,b)=>a+b,0)
  return '<div class="overline">Tag '+s.day+' <span></span> '+(!s.health?'Erloschen':s.workers<50?'Jungkolonie':'Wachstum')+
    '</div><h1>Lasius niger</h1><p>Schwarze Wegameise</p>'+seasonPanel()+
    '<div class="rows">'+row('crown','Königin',s.health?1:0)+row('bug','Arbeiterinnen',s.health?s.workers:0)+
    row('egg','Brut',s.health?count:0)+(count&&s.health?'<div class="details">'+broodCounts(s.stages,true)+'</div>':'')+
    (s.health?stockRows():'')+
    '</div><div class="metrics"><div class="metric">'+icon('thermometer')+'Umgebung<b>'+num(s.temp)+' °C</b></div>'+
    '<div class="metric">'+icon('droplets')+'Nestfeuchte<b>'+num(s.moisture)+' %</b></div></div>'+
    climatePanel()+callout(...advice())+(!s.started?button('start','Kolonie gründen'):!s.health?button('restart','Neu gründen','rotate-ccw'):button('care','Pflege öffnen','sprout',true))+
    activityPanel()+(s.health?supplyPanel():'')+
    '<details id="timing"><summary>Zeit und Entwicklung</summary><p>Ein Tag dauert 24 Stunden. Während der aktiven Saison legt die Königin einzelne Eier in wechselnden Abständen. Das Tagebuch hält die Zeitpunkte fest.</p>'+
    (s.season?.resting?'<p>Die Brutentwicklung ruht bis zur Erwärmung im Frühjahr.</p>':'<p>Bei gleichbleibend '+num(s.temp)+' °C und guter Versorgung ergibt das Modell folgende mittlere Dauer.</p>')+
    ['Ei','Larve','Vorpuppen- und Puppenstadium'].map((label,i)=>'<div>'+label+'<b>'+(s.durations[i]==null?(i===1 && s.season?.growth?'Anlaufphase':'Ruht'):num(s.durations[i])+' Tage')+'</b></div>').join('')+
    '<p>Diese Schätzung gilt für die Umgebungstemperatur. Die Brut entwickelt sich mit der Temperatur ihrer jeweiligen Kammer.</p></details>'
}
function render() {
  if (!s) return
  sync(s)
  visit(s)
  document.querySelector('[data-tab=report]').hidden=!s.started || !s.observations
  if(tab==='report' && !s.observations)tab='home'
  $('#modules').hidden=!s.started || !s.health || view==='preview'
  $('#alert').hidden=!advice()[2]||!s.health
  document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('selected',b.dataset.tab===tab))
  const panel=$('#panel')
  const markup=tab==='report'?reportPanel(s):tab==='modules' && s.health && s.started?modulePanel():tab==='log'?logPanel():tab==='care'&&s.health?carePanel():colonyPanel()
  if(panel.source!==markup) {
    const openDetails=[...panel.querySelectorAll('details[open]')].map(el=>el.id)
    const rosterTop=$('.roster')?.scrollTop||0
    panel.source=markup
    panel.innerHTML=markup
    for (const id of openDetails) if($('#'+id)) $('#'+id).open=true
    if($('.roster'))$('.roster').scrollTop=rosterTop
    lucide.createIcons()
  }
  connection()
}

function connection() {
  const live=$('#live')
  const label=storageFault?'Speicherfehler':!connected?'Offline':!s.started?'Startbereit':s.health?'Echtzeit':'Beendet'
  live.textContent=s?.demo?'Testkolonie · '+label:label
  live.classList.toggle('fault',!connected)
  if (!s) {
    $('#panel').textContent=storageFault?'Spielstand gesperrt. Bitte Sicherungen prüfen.':'Verbindung unterbrochen. Neuer Versuch in wenigen Sekunden.'
    return
  }
  const line=$('#connection')
  if (line) {
    const when=new Date(s.now).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'medium'})
    const status=connected?(s.pi?'Pi verbunden':'Verbunden'):label
    line.classList.toggle('fault',!connected || !!s.macBackupFailed)
    line.textContent=status+' · Zuletzt bestätigt am '+when+
      (!connected?' · Pflege gesperrt':s.macBackupFailed?' · Mac-Sicherung fehlgeschlagen':'')
  }
  for(const b of document.querySelectorAll('#panel [data-cmd]')) {
    if (!operations.includes(b.dataset.cmd)) continue
    if (!b.dataset.available) b.dataset.available=String(!b.disabled)
    b.disabled=!connected || writing || b.dataset.available==='false'
  }
}
function select(name,area='home') {
  view=name
  tab=area
  if(area==='report')fetchReport(render)
  expanded=false
  setPreview(name==='preview')
  $('#preview').setAttribute('aria-pressed',String(name==='preview'))
  show('wald')
  render()
}
const operations=['start','restart','mist','water','feed','drop',...moduleActions]
const key=action=>'formica.pending.'+action
function reconcile(state) {
  for (const action of operations) {
    const id=localStorage.getItem(key(action))
    if (!id) continue
    if (state.receipts?.some(r=>r.id===id && r.action===action)) {
      localStorage.removeItem(key(action))
      notice('Die letzte Aktion wurde gespeichert.')
    }
    // If an earlier POST is still in flight, an explicit retry must use the same ID.
  }
}
async function request(action) {
  if (pending || (action && (!connected || !operations.includes(action)))) return
  if (action && Date.now()-confirmedAt>30000) {
    connected=false
    connection()
    notice('Der Spielstand wird zuerst aktualisiert.')
    return request()
  }
  pending=true
  writing=!!action
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),15000)
  try {
    const options={signal:controller.signal}
    if (action) {
      connection()
      const id=localStorage.getItem(key(action)) || crypto.randomUUID()
      localStorage.setItem(key(action),id)
      options.method='POST'
      options.headers={'X-Formica':'1','X-Formica-Id':id}
    }
    const res=await fetch('/api/'+(action||'state'),options)
    const state=await res.json()
    storageFault=!!state.storage
    if (res.status===409 && action) {
      localStorage.removeItem(key(action))
      notice(state.error)
      connected=false
      setTimeout(()=>request(),0)
      return
    }
    if(!res.ok) throw Error(state.error)
    s=state
    confirmedAt=Date.now()
    offset=s.now-confirmedAt
    clearTimeout(boundary)
    if(s.ants && s.health)boundary=setTimeout(()=>request(),Math.max(500,s.time+60075-s.now))
    connected=true
    reconcile(s)
    if (action) {
      if(action==='start'||action==='restart') select('wald')
      else {
        sync(s)
        focus(({attach:'wald',detach:'wald',heathMist:'heath',meadowMist:'anlage',drain:'eastTube',resume:'eastTube'})[action]||action)
      }
      notice(s.journal[0].message)
    }
    render()
  } catch(e) {
    connected=false
    notice(e instanceof TypeError || e.name==='AbortError'?'Verbindung zum Server unterbrochen.':e.message)
  } finally {
    clearTimeout(timeout)
    pending=false
    writing=false
    connection()
  }
}
function bookmark(laid){
  pin(laid)
  watchEgg(laid)
  notice('Brut im Bericht vorgemerkt.')
  render()
}
$('#scene').addEventListener('watch-egg',e=>bookmark(e.detail))
document.addEventListener('change',e=>{
  if(e.target.dataset.report){
    const key=e.target.dataset.report
    reportAction(e.target,render)
    document.querySelector('[data-report="'+key+'"]')?.focus({preventScroll:true})
  }
})
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b) return
  if(b.dataset.egg){bookmark(Number(b.dataset.egg));sceneIntoView();return}
  if(b.dataset.report)return reportAction(b,render)
  const {tab:area,view:name,cmd}=b.dataset
  if(b.dataset.room){
    focus('room',b.dataset.room)
    sceneIntoView()
  }
  if(b.dataset.ant) {
    focus('follow',Number(b.dataset.ant))
    sceneIntoView()
  }
  if(b.dataset.spot) {
    focus(b.dataset.spot)
    sceneIntoView()
  }
  if(b.id==='growth'){
    expanded=!expanded
    setPreview(true,expanded)
    focus('wald')
    sceneIntoView()
    return render()
  }
  if(b.id==='preview') select(view==='preview'?'wald':'preview')
  if(b.id==='marker') focus('nest')
  if(name) {focus(name);sceneIntoView()}
  if(area||['care','home'].includes(cmd)) {
    const target=area||cmd
    select('wald',target)
    if (matchMedia('(max-width:940px)').matches) $(target==='home'?'.viewer':'aside').scrollIntoView({behavior:'smooth'})
  } else if (cmd && (cmd!=='restart'||confirm('Das alte Tagebuch wird ersetzt. Neue Kolonie gründen?'))) request(cmd)
})
function sceneIntoView(){
  if(matchMedia('(max-width:940px)').matches) $('.viewer').scrollIntoView({behavior:'smooth'})
}
const tick=()=>$('time').textContent=new Date(Date.now()+offset).toLocaleTimeString('de-DE')
tick()
setInterval(tick,1000)
select('wald')
request()
setInterval(()=>request(),15000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)request()})

