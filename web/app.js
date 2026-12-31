import {language,locale,setLanguage,t,message,num} from './i18n.js'
import {dropCapacity} from './sources.js'
import {pin,visit,fetchReport,reportPanel,reportAction} from './report.js'
import {moduleActions,tanks,galleries,digWork,dugSegments} from './modules.js'
import { localizeScene, watchEgg, show, sync, focus, setPreview } from './scene.js'
import { labels, workerAt, names } from './trails.js'
const $ = q=>document.querySelector(q)
const icon = name => '<i data-lucide="'+name+'"></i>'

const row = (symbol,label,value)=>'<div class="row">'+icon(symbol)+label+'<b>'+value+'</b></div>'
const button = (cmd,label,symbol='arrow-right',secondary=false)=>
  '<button class="primary '+(secondary?'secondary':'')+'" data-cmd="'+cmd+'">'+label+icon(symbol)+'</button>'
const callout = (title,words,warn=false)=>'<div class="callout '+(warn?'warn':'')+'"><h3>'+
  icon(warn?'triangle-alert':'sprout')+title+'</h3><p>'+words+'</p></div>'
let boundary
let connected=false, storageFault=false, writing=false, confirmedAt=0
let s, tab='home', view='wald', pending=false, timer, offset=0
function notice(msg) {
  $('#toast').textContent=message(msg)
  $('#toast').hidden=false
  clearTimeout(timer)
  timer=setTimeout(()=>$('#toast').hidden=true,3600)
}
const point = (location,label)=>'<button data-spot="'+location+'">'+icon('scan-search')+label+icon('chevron-right')+'</button>'
const locations={mist:'Nestzone',water:'Tränke',feed:'Futterstelle',nursery:'Brutkammer',nest:'Königin'}
const urgency=['','Heute prüfen','Pflege empfohlen','Dringend']
function duration(range) {
  if(!range)return t('Offen')
  const [low,high]=range
  if(high===0)return t('Jetzt')
  if(high<1)return t('Unter 1 Std.')
  const days=low>=48, unit=days?' '+t('Tage'):' '+t('Std.'), scale=days?24:1
  const a=Math.max(1,Math.round(low/scale)),b=Math.round(high/scale)
  return (a===b?t('ca.')+' '+a:a+'–'+b)+unit
}
const resources=[
  ['food','feed','Futterstelle','Füttern',25,'Leer'],
  ['moisture','mist','Nestfeuchte','Befeuchten',52,'Kritisch bei 38 %'],
  ['water','water','Tränke','Auffüllen',25,'Leer']
]
function advice() {
  if (!s.started) return [t('Bereit zum Start'),t('Eine Königin und 20 Arbeiterinnen ziehen ein. Die Zeit läuft auch bei geschlossenem Fenster weiter.')]
  if (!s.health) return [t('Kolonie erloschen'),message(s.journal[0].message),true]
  const f=s.forecast
  if(!f)return [t('Pflege'),t('Verbrauchswerte werden geladen.')]
  const first=f.alerts[0]
  if(first) return [t(urgency[first.level])+' · '+t(first.title),t(first.text),true]
  if(s.season?.resting)return [t('Ruhe im Nest'),t('Prüfe Wasser und Nestfeuchte regelmäßig. Die Kolonie lebt von ihren Körperreserven.')]
  const [key,,name]=resources.filter(([k])=>f[k].due).sort(([a],[b])=>f[a].due[0]-f[b].due[0])[0]
  const when=duration(f[key].due).replace(t('ca.')+' ','').replace('Tage','Tagen')
  return [t('Gut versorgt'),t('Prüfe als Nächstes die {0} in etwa {1}.',language==='en'?t(name).toLowerCase():name,when)]
}
function careHints() {
  if(!s.forecast?.alerts.length)return callout(...advice())
  return s.forecast.alerts.map(({title,text,level,spot})=>
    '<section class="care-hint level-'+level+'"><small>'+t(urgency[level])+'</small><h3>'+t(title)+'</h3><p>'+t(text)+'</p>'+
      point(spot,t('{0} ansehen',t(locations[spot])))+'</section>').join('')
}
function supplyPanel() {
  const last=s.lastMeal ? new Date(s.lastMeal).toLocaleString(locale,{dateStyle:'short',timeStyle:'short'}) : t('Noch keine')
  return '<details id="supply"><summary>'+t('Futterverteilung')+'</summary>'+
    '<p>'+t('Die Futterstelle enthält Zucker und Eiweiß. Die Arbeiterinnen speichern flüssige Nahrung im Kropf und geben sie von Mund zu Mund weiter.')+'</p>'+
    '<div>'+t('Lieferungen ins Nest')+'<b>'+s.deliveries+'</b></div>'+
    '<div>'+t('Fütterungen der Königin')+'<b>'+s.meals+'</b></div>'+
    '<div>'+t('Letzte Fütterung')+'<b>'+last+'</b></div>'+
    '<div>'+t('Eiweiß im Nest')+'<b>'+(s.proteinAvailable?t('Verfügbar'):t('Ausstehend'))+'</b></div>'+
    '<p>'+t('Eiweiß dient der Eiablage und dem Wachstum der Larven. Es gehört nicht zum Zuckervorrat. Die Zähler gelten seit Einführung der Futterverteilung.')+'</p></details>'
}
function stockRows() {
  return row('droplet',t('Zuckervorrat'),num(s.cropPercent)+' %')+row('wheat',t('Sättigung der Königin'),num(s.reserve)+' %')
}
function resourceRow([key,cmd,title,action,threshold]) {
  const value=s[key], projected=s.forecast?.[key]
  const enabled=s.started && (cmd==='mist'?value<=75:cmd==='water'?value<95:s.established && value<80)
  const level=s.forecast?.alerts.find(a=>a.spot===cmd)?.level||0
  let until=key==='food' && s.season?.resting?t('Sammelpause'):''
  if(projected?.due && value>threshold) until=t('Bis')+' '+threshold+' % · '+duration(projected.due)
  else if(projected?.critical) until=projected.critical[1]===0?
    (cmd==='mist'?t('Kritisch trocken'):t('Leer')):(cmd==='mist'?t('Bis 38 %'):t('Bis leer'))+' · '+duration(projected.critical)
  return '<section class="resource level-'+level+'"><div class="resource-title">'+
    '<button data-spot="'+cmd+'" title="'+t('{0} ansehen',t(locations[cmd]))+'">'+icon('scan-search')+t(title)+'</button>'+
    '<b>'+num(value)+' %</b></div>'+
    '<div class="gauge"><span style="width:'+value+'%"></span><i style="left:'+threshold+'%"></i></div>'+
    '<div class="resource-bottom"><span>'+until+'</span><button data-cmd="'+cmd+'" class="secondary" '+(enabled?'':'disabled')+'>'+t(action)+'</button></div></section>'
}
function consumption() {
  const f=s.forecast
  if(!f)return ''
  const period=f.minutes<60?f.minutes+' '+t('Min.'):Math.floor(f.minutes/60)+' '+t('Std.')
  return '<details id="consumption"><summary>'+t('Verbrauchsprognose')+'</summary><p>'+
    (f.minutes?t('Modell und Verbrauch der letzten')+' '+period:t('Startschätzung aus dem Koloniemodell.'))+
    ' '+t('Die Spannen gelten ohne weitere Pflege. Die Markierung zeigt die Pflegeschwelle.')+'</p>'+
    resources.map(([key,,name,,,limit])=>key==='food' && s.season?.resting?'<div>'+t('Futterschale')+'<b>'+t('Sammelpause')+'</b></div>':'<div>'+t(name)+'<b>'+(f[key].rate?num(f[key].rate)+' '+t('Pkt./Tag'):t('Offen'))+'</b></div>'+
      '<div>'+t(limit)+'<b>'+duration(f[key].critical)+'</b></div>').join('')+
    '<p>'+t('Die Raten sind Prozentpunkte pro Tag. Beim Futter zählen auch die Vorräte im Nest und laufende Transporte. Die Schale leert sich in Schüben.')+'</p></details>'
}
function carePanel() {
  const f=s.forecast
  const stock=s.season?.resting?t('Keine Außenwege während der Ruhe. Körperreserve')+' · '+num(s.season.reserves)+' %':f && s.cropPercent>0?t('Ohne Nachschub reicht der Zucker im Nest noch')+' '+(f.sugarHours<1?t('weniger als eine Stunde.'):t('etwa')+' '+Math.round(f.sugarHours)+' '+t('Std.')):
    (s.runs.some(run=>run.kind==='sugar')?t('Zuckertransport geplant oder unterwegs.'):t('Kein Zucker im Nest eingelagert.'))
  return '<div class="overline">'+t('Gesamtanlage')+'</div><h1>'+t('Pflege')+'</h1><p>'+t('Tag')+' '+s.day+' · '+t('Zustand')+' '+Math.ceil(s.health)+' %</p>'+
    '<div id="connection" role="status"></div>'+careHints()+
    '<div class="resources">'+resources.map(resourceRow).join('')+'</div>'+
    (s.observations?'<section class="module-link"><button data-spot="drop">'+icon('scan-search')+t('Zuckertropfen am Moos')+'</button>'+
      '<p>'+num(100*(s.drop||0)/dropCapacity)+' % · '+t('Zusätzlicher Zucker. Eiweiß gibt es nur in der Schale.')+'</p>'+
      '<button class="primary secondary" data-cmd="drop" '+(s.drop?'disabled':'')+'>'+t('Tropfen anbieten')+'</button></section>':'')+
    '<div class="reserves">'+stockRows()+
    row('sprout',t('Eiweiß für Larven'),!s.stages[1]?t('Keine Larven'):s.season && !s.season.growth?'Diapause':s.proteinAvailable?t('Verfügbar'):t('Fehlt'))+
    '<p>'+stock+'</p></div>'+consumption()+supplyPanel()+
    (s.started?button('home',t('Zum Terrarium'),'arrow-left',true):button('start',t('Kolonie gründen')))
}
function logPanel() {
  return '<div class="overline">'+t('Gesamtanlage')+'</div><h1>'+t('Tagebuch')+'</h1><p>'+t('Entwicklung und Pflege')+'</p><div class="entries">'+
    (s.journal.map(e=>'<section><small>'+t('Tag')+' '+(Math.floor((e.at-s.start)/86400000)+1)+' · '+
      new Date(e.at).toLocaleString(locale,{dateStyle:'short',timeStyle:'short'})+'</small><p>' +message(e.message)+'</p></section>').join('')||
      '<p>'+t('Mit der Gründung beginnt dein Tagebuch.')+'</p>')+'</div>'+button('home',t('Zum Terrarium'),'arrow-left',true)
}
function activityPanel(){
  if(!s.activity || !s.health)return ''
  const mode={winter:t('Winterruhe'),hunger:t('Nahrungssuche'),new:t('Neues Gebiet'),fresh:t('Futter entdeckt'),refill:t('Vorräte auffüllen'),quiet:t('Ruhephase'),explore:t('Erkundung'),full:t('Gut versorgt')}
  const l=s.activity
  let outside=0
  const list=s.ants.map((a,i)=>{
    const m=workerAt(s,i,s.now)
    if(m.p[1]>=0)outside++
    return '<button data-ant="'+a.id+'"><b>'+t('Nr.')+' '+a.id+'</b><span>'+t(labels[m.job])+'</span>'+icon('scan-search')+'</button>'
  }).join('')
  return '<details id="activity"><summary>'+t('Aktivität')+' · '+mode[l.phase]+'</summary>'+
    '<div>'+t('Außerhalb des Nests')+'<b>'+outside+' '+t('von')+' '+s.workers+'</b></div>'+
    '<div>'+t('Erkundete Orte')+'<b>'+l.visited+'</b></div>'+
    '<div>'+t('Begegnungen')+'<b>'+l.contacts+'</b></div><div>'+t('Futterübergaben untereinander')+'<b>'+l.exchanges+'</b></div>'+
    '<div>'+t('Bruttransporte')+'<b>'+l.moves+'</b></div><div>'+t('Abfalltransporte')+'<b>'+l.dump+'</b></div>'+
    '<p>'+t('Wähle eine Arbeiterin zum Beobachten. Die Liste zeigt den letzten Serverstand.')+'</p>'+
    '<section class="roster">'+list+'</section></details>'
}
function broodCounts(counts,includeEmpty=false){
  return counts.map((n,i)=>{
    const label=(n===1?[t('Ei'),t('Larve'),t('Puppe')]:[t('Eier'),t('Larven'),t('Puppen')])[i]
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
    return '<button data-room="'+id+'"><span>'+t(names[id])+
      (brood?'<small>'+brood+'</small>':'')+'</span><b>'+num(c.temp)+' °C</b><b>'+num(c.moisture)+' %</b>'+icon('chevron-right')+'</button>'
  })
  return '<details id="climate"><summary>'+t('Kammerklima')+'</summary>'+
    '<p>'+t('Wähle eine Kammer, um sie im Nest anzusehen.')+'</p>'+rows.join('')+
    '<p>'+t('Wasser erreicht die Kammern zeitversetzt. Die Arbeiterinnen wählen den Brutplatz nach Entwicklungsstadium, Temperatur, Feuchte und freiem Platz.')+'</p></details>'
}
function modulePanel(){
  const {forest,heath}=s.modules
  const visit=(key,label)=>'<button data-spot="'+key+'">'+icon('scan-search')+label+'</button>'
  const room=(id,spot,cmd)=>{
    const wet=s.modules[id].moisture
    return '<section class="resource"><div class="resource-title">'+visit(spot,t(tanks[id].label))+'<b>'+num(wet)+' %</b></div>'+
      '<div class="gauge"><span style="width:'+wet+'%"></span></div>'+
      '<div class="resource-bottom"><span>'+(id==='forest'?t('Nestfeuchte'):t('Bodenfeuchte'))+'</span>'+
      '<button class="secondary" data-cmd="'+cmd+'" '+(wet>75?'disabled':'')+'>'+t('Befeuchten')+'</button></div></section>'
  }
  const occupied=s.reservations>0
  const passage=heath.connected?'<section class="module-link">'+visit('eastTube',t('Übergang zur Heide'))+
    '<p>'+(occupied?s.reservations+' '+(s.reservations===1?t('Rückweg reserviert.'):t('Rückwege reserviert.')):t('Alle Wege frei.'))+
    (heath.draining?' '+t('Neue Ausflüge pausieren.'):'')+'</p>'+
    (occupied?(heath.draining?'':button('drain',t('Arena räumen'),'arrow-left',true)):button('detach',t('Heidearena abkoppeln'),'unlink',true))+
    (heath.draining?button('resume',t('Ausflüge zulassen'),'route',true):'')+'</section>':
    '<section class="module-link"><h3>'+t('Heidearena')+'</h3><p>'+t('Erweitert die Wiesenarena um einen trockeneren Lebensraum mit zwei Rampen und einer Glasröhre.')+'</p>'+
    button('attach',t('Heidearena ankoppeln'),'link')+'</section>'
  const work=galleries.map(g=>forest[g.chamber]/(g.points.length*digWork))
  const done=work.filter(n=>n===1).length
  const digging=work.find(n=>n>0 && n<1)
  return '<div class="overline">'+t('Anlage')+' · '+(heath.connected?'3':'2')+' '+t('Becken')+'</div><h1>'+t('Becken')+'</h1>'+
    '<div id="connection" role="status"></div>'+room('forest','mist','mist')+climatePanel()+room('meadow','anlage','meadowMist')+
    (heath.connected?room('heath','heath','heathMist'):'')+passage+
    '<section class="module-link">'+visit('galleries',t('Grabgänge am Fenster'))+
    '<p>'+(digging?t('Kammer im Ausbau')+' · '+Math.floor(100*digging)+' %':done?done+' '+(done===1?t('zusätzliche Kammer'):t('zusätzliche Kammern')):t('Die Kolonie gräbt bei Platzbedarf selbstständig.'))+'</p></section>'+
    point('spoil',t('Aushub')+' · '+dugSegments(s)+' '+t('Abschnitte'))+
    button('home',t('Zum Terrarium'),'arrow-left',true)
}
function seasonPanel(){
  const y=s.season
  if(!s.started||!s.health||!y)return ''
  const minutes=Math.round(y.daylight*60)
  const hours=Math.floor(minutes/60)+' h '+(minutes%60)+' min'
  if(y.phase==='build')return '<details id="season"><summary>'+icon('sprout')+t(y.label)+
    '<span>'+hours+' '+t('Licht')+'</span>'+icon('chevron-down')+'</summary>'+
    '<p>'+t('Das Nest bleibt diesen Winter warm. Bei guter Versorgung legt die Königin weiter Eier. Die Brut entwickelt sich in Echtzeit.')+'</p>'+
    '<p>'+t('Ab August')+' '+new Date(y.buildUntil).getUTCFullYear()+' '+t('bereitet sich die Kolonie auf die Winterruhe im November vor.')+'</p></details>'
  const note={
    prepare:t('Die Königin legt keine neuen Eier. Vor der Abkühlung können vorhandene Eier schlüpfen und Puppen ihre Entwicklung abschließen.'),
    cooling:t('Das Nest kühlt über drei Wochen ab. Die Larven ruhen, die Arbeiterinnen stellen ihre Ausflüge nach und nach ein.'),
    winter:t('Die Königin legt keine Eier. Larven überwintern mit ihrem bisherigen Entwicklungsstand. Die Erwärmung beginnt im April.'),
    spring:y.resting?t('Das Nest erwärmt sich. Die Arbeiterinnen warten noch auf wärmere Tage.'):y.growth?t('Larven wachsen wieder. Die Königin nimmt die Eiablage bei guter Versorgung wieder auf.'):t('Die ersten Sammlerinnen kommen ins Freie. Die Larven ruhen noch.'),
    summer:y.storing?t('Die Eiablage lässt nach. Die Kolonie baut Energiereserven für den Winter auf.'):t('Lange Tage und Wärme begünstigen Brutpflege und Erkundung.'),
    autumn:t('Die Eiablage pausiert. Die letzten Eier und Puppen entwickeln sich noch. Larven ruhen bis zum Frühjahr.')
  }[y.phase]
  const symbol=y.resting?'snowflake':y.phase==='spring'?'sprout':y.phase==='summer'?'sun':'leaf'
  return '<details id="season" class="'+(y.resting?'cold':'')+'"><summary>'+icon(symbol)+t(y.label)+
    '<span>'+hours+' '+t('Licht')+'</span>'+icon('chevron-down')+'</summary><p>'+note+'</p>'+
    '<div>'+t('Körperreserve')+'<b>'+num(y.reserves)+' %</b></div>'+
    '<meter min="0" max="100" value="'+y.reserves+'" aria-label="'+t('Körperreserve')+'"></meter>'+
    '<p>'+t('Das Terrarium folgt dem mitteleuropäischen Jahreslauf. Die Körperreserve wird vor dem Winter aus eingetragener Nahrung aufgebaut.')+'</p></details>'
}
let expanded=false
function colonyPanel() {
  if(view==='preview')return '<div class="overline">'+t('Vorschau')+'</div><h1>'+t('Große Kolonie')+'</h1><p>'+(expanded?250:80)+' '+t('Arbeiterinnen')+' · 50 '+t('Bruttiere')+'</p><div class="rows">'+point('nest',t('Königin'))+point('nursery',t('Brutkammer'))+point('tube',t('Verbindungsröhre'))+point('feed',t('Futterstelle'))+'</div>'+
    (expanded?point('eastTube',t('Zweiter Übergang'))+point('heath',t('Heidearena'))+point('galleries',t('Grabgänge'))+point('spoil',t('Aushub am Nesteingang')):'')+
    '<button class="primary secondary" id="growth">'+(expanded?t('Zurück zu 80 Arbeiterinnen'):t('Ausbau mit 250 ansehen'))+'</button>'+
    callout(t('Beispielanlage'),t('Die eigene Kolonie läuft im Hintergrund weiter. Die Vorschau verändert den Spielstand nicht.'))+button('home',t('Vorschau beenden'),'arrow-left')
  const count=s.stages.reduce((a,b)=>a+b,0)
  return '<div class="overline">'+t('Tag')+' '+s.day+' <span></span> '+(!s.health?t('Erloschen'):s.workers<50?t('Jungkolonie'):t('Wachstum'))+
    '</div><h1>Lasius niger</h1><p>'+t('Schwarze Wegameise')+'</p>'+seasonPanel()+
    '<div class="rows">'+row('crown',t('Königin'),s.health?1:0)+row('bug',t('Arbeiterinnen'),s.health?s.workers:0)+
    row('egg',t('Brut'),s.health?count:0)+(count&&s.health?'<div class="details">'+broodCounts(s.stages,true)+'</div>':'')+
    (s.health?stockRows():'')+
    '</div><div class="metrics"><div class="metric">'+icon('thermometer')+t('Umgebung')+'<b>'+num(s.temp)+' °C</b></div>'+
    '<div class="metric">'+icon('droplets')+t('Nestfeuchte')+'<b>'+num(s.moisture)+' %</b></div></div>'+
    climatePanel()+callout(...advice())+(!s.started?button('start',t('Kolonie gründen')):!s.health?button('restart',t('Neu gründen'),'rotate-ccw'):button('care',t('Pflege öffnen'),'sprout',true))+
    activityPanel()+(s.health?supplyPanel():'')+
    '<details id="timing"><summary>'+t('Zeit und Entwicklung')+'</summary><p>'+t('Ein Tag dauert 24 Stunden. Während der aktiven Saison legt die Königin einzelne Eier in wechselnden Abständen. Das Tagebuch hält die Zeitpunkte fest.')+'</p>'+
    (s.season?.resting?'<p>'+t('Die Brutentwicklung ruht bis zur Erwärmung im Frühjahr.')+'</p>':'<p>'+t('Bei gleichbleibend {0} °C und guter Versorgung ergibt das Modell folgende mittlere Dauer.',num(s.temp))+'</p>')+
    [t('Ei'),t('Larve'),t('Vorpuppen- und Puppenstadium')].map((label,i)=>'<div>'+label+'<b>'+(s.durations[i]==null?(i===1 && s.season?.growth?t('Anlaufphase'):t('Ruht')):num(s.durations[i])+' '+t('Tage'))+'</b></div>').join('')+
    '<p>'+t('Diese Schätzung gilt für die Umgebungstemperatur. Die Brut entwickelt sich mit der Temperatur ihrer jeweiligen Kammer.')+'</p></details>'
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
  const label=storageFault?t('Speicherfehler'):!connected?'Offline':!s.started?t('Startbereit'):s.health?t('Echtzeit'):t('Beendet')
  live.textContent=s?.demo?t('Testkolonie')+' · '+label:label
  live.classList.toggle('fault',!connected)
  if (!s) {
    $('#panel').textContent=storageFault?t('Spielstand gesperrt. Bitte Sicherungen prüfen.'):t('Verbindung unterbrochen. Neuer Versuch in wenigen Sekunden.')
    return
  }
  const line=$('#connection')
  if (line) {
    const when=new Date(s.now).toLocaleString(locale,{dateStyle:'short',timeStyle:'medium'})
    const status=connected?(s.pi?t('Pi verbunden'):t('Verbunden')):label
    line.classList.toggle('fault',!connected || !!s.macBackupFailed)
    line.textContent=status+' · '+t('Zuletzt bestätigt am')+' '+when+
      (!connected?' · '+t('Pflege gesperrt'):s.macBackupFailed?' · '+t('Mac-Sicherung fehlgeschlagen'):'')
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
      notice(t('Die letzte Aktion wurde gespeichert.'))
    }
    // If an earlier POST is still in flight, an explicit retry must use the same ID.
  }
}
async function request(action) {
  if (pending || (action && (!connected || !operations.includes(action)))) return
  if (action && Date.now()-confirmedAt>30000) {
    connected=false
    connection()
    notice(t('Der Spielstand wird zuerst aktualisiert.'))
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
    notice(e instanceof TypeError || e.name==='AbortError'?t('Verbindung zum Server unterbrochen.'):e.message)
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
  notice(t('Brut im Bericht vorgemerkt.'))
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
  } else if (cmd && (cmd!=='restart'||confirm(t('Das alte Tagebuch wird ersetzt. Neue Kolonie gründen?')))) request(cmd)
})
function sceneIntoView(){
  if(matchMedia('(max-width:940px)').matches) $('.viewer').scrollIntoView({behavior:'smooth'})
}
const tick=()=>$('time').textContent=new Date(Date.now()+offset).toLocaleTimeString(locale)
const languageKey='formica.language'
const picker=$('#language')
// Keep the original text nodes so icons, badges and camera controls survive a switch.
const captions=[...document.querySelectorAll('nav button,.views button,.extra button,.controls')]
  .flatMap(el=>[...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE && n.data.trim()))
  .map(node=>[node,node.data])
const hints=['aria-label','title'].flatMap(attr=>[...document.querySelectorAll('['+attr+']')]
  .map(el=>[el,attr,el.getAttribute(attr)]))
function applyLanguage(code) {
  setLanguage(code)
  picker.value=language
  document.title=t('Formica · Gesamtanlage')
  for(const [node,source] of captions)node.data=t(source)
  for(const [el,attr,source] of hints)el.setAttribute(attr,t(source))
  localizeScene()
  tick()
  $('#toast').hidden=true
  if(s)render()
  else if($('#panel p'))$('#panel p').textContent=t('Terrarium wird geladen …')
  else connection()
}
picker.addEventListener('change',()=>{
  applyLanguage(picker.value)
  localStorage.setItem(languageKey,language)
})
window.addEventListener('storage',e=>{if(e.key===languageKey)applyLanguage(e.newValue)})
applyLanguage(localStorage.getItem(languageKey))
setInterval(tick,1000)
select('wald')
request()
setInterval(()=>request(),15000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)request()})

