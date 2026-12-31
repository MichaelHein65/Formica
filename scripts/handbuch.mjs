import {readFileSync as read, writeFileSync as write, mkdirSync} from 'node:fs'
import {chromium} from 'playwright'


const repo='https://github.com/MichaelHein65/Formica'
const link=(file,label)=>`<a href="${repo}/blob/main/${file}">${label}</a>`
const fig=(file,label)=>`<figure><img src="${file.includes('/')?file:'bilder/'+file+'.jpg'}" alt="${label}"><figcaption>${label}</figcaption></figure>`
const duo=(a,b)=>'<div class="duo">'+a+b+'</div>'
const para=(title,body)=>`<div><h2>${title}</h2><p>${body}</p></div>`
const tip=t=>'<aside>'+t+'</aside>'
const docs=[]
const page=(category,title,lead,body)=>docs.push(`<section><header><span>Formica</span>${category}</header>
<h1>${title}</h1><p class="lead">${lead}</p><article>${body}</article>
<footer><span>Waldterrarium &nbsp; / &nbsp; Lasius niger</span><b>${String(docs.length+1).padStart(2,'0')}</b></footer></section>`)
const data=file=>read('docs/'+file+'.csv','utf8').trim().split('\n').slice(1).map(l=>l.split(',').map((x,i)=>i<2?x:Number(x)))
const a=data('Aufbau'),b=data('Winterstart')
const months=['Start','Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez']
const mark=read('web/index.html','utf8').match(/<svg.*?<\/svg>/s)[0]
docs.push(`<section class="cover"><div class="logo">${mark} Formica</div>
<h1>Ein Jahr<br>unter der Erde</h1>
<p>Eine Königin, zwanzig Arbeiterinnen und zwei Eier.<br>Wie verändert sich das Nest bis zum nächsten Winter?</p>
<img src="bilder/blick.jpg" alt="Königin und Arbeiterinnen im 3D-Nest">
<div class="index"><b>02</b> Erste Schritte <b>08</b> Zwei Jahresläufe <b>13</b> Dein eigenes System</div>
<footer><span>Handbuch zur Echtzeitsimulation</span><b>2027</b></footer></section>`)
page('Einstieg','Das erste Nest','Öffne zuerst die Demo. Dort kannst du füttern, in die Kammern schauen und den Bericht lesen, ohne einen dauerhaften Spielstand anzulegen.',
fig('start','Testkolonie im Browser. Links liegt das Nest unter der Wurzel, rechts die Wiesenarena.')+
`<h2>In wenigen Schritten zur Demo</h2><p>Du brauchst Git, Node.js ab Version 18 mit npm und einen Browser mit WebGL 2. Öffne ein Terminal und führe diese Befehle nacheinander aus.</p>
<pre>git clone ${repo}.git
cd Formica
npm ci
npm run demo</pre>
<p>Öffne <a href="http://127.0.0.1:48974">127.0.0.1:48974</a>. Die Demo bringt zwei Tage Vorgeschichte mit. Beende sie mit Strg+C. Beim nächsten Start beginnt eine neue Testkolonie.</p>`+
tip('<b>Für deine eigene Kolonie</b> starte im frischen Klon <code>npm start</code>, öffne <a href="http://127.0.0.1:4173">127.0.0.1:4173</a> und wähle „Kolonie gründen“. Dein Rechner genügt.'))
page('Rundgang','Von der Wurzel zur Wiese','Unter der Wurzel liegen die Kammern. Die Arbeiterinnen verlassen das Nest am Eingang, laufen eine Rampe hinauf und wechseln durch die Röhre ins zweite Becken.',
fig('wald','Waldterrarium im Querschnitt. Die Königin sitzt links unten, die Brutkammern liegen rechts davon.')+
duo(fig('rampen','Die Röhre verbindet Wald und Wiese.'),fig('wiese','Futterschale und Tränke stehen in der Wiesenarena.'))+
duo(para('Die Kamera führen','Ziehe zum Verschieben und zoome mit dem Mausrad. Mit der rechten Maustaste drehst du die Ansicht. „Übersicht“ bringt dich zurück.'),para('Einem Tier folgen','Wähle „Sammlerin folgen“ oder öffne „Aktivität“ und wähle eine Arbeiterin. Auch eine Pause im Nest gehört zu ihrem Weg.')))
page('Versorgung','Was fehlt der Kolonie?','Eine leere Schale und eine hungrige Königin sind zwei verschiedene Beobachtungen. Im Nest können noch Vorräte liegen, während draußen schon Nachschub nötig ist.',
fig('versorgung','Die Demo zeigt eine leere Schale. Über „Füttern“ kannst du die Portion erneuern.')+
duo(fig('schale','Vorschau einer Sammlerin an der Schale.'),fig('wasser','Die Tränke hat einen eigenen Füllstand.'))+
duo(para('Futter und Wasser','Lies zuerst den obersten Hinweis. Die Schale liefert Zucker und Eiweiß. Der Tropfen am Moos ergänzt nur Zucker. Fülle die Tränke unabhängig davon auf.'),para('Feuchte','„Befeuchten“ wirkt zeitversetzt auf die einzelnen Räume. Sieh später im Kammerverlauf nach, wie weit das Wasser gekommen ist.')))
page('Beobachten','Was geschah über Nacht?','Ein Ei liegt heute in einer anderen Kammer. Hat eine Arbeiterin es nach dem Befeuchten dorthin getragen? Mit dem Bericht kannst du die Reihenfolge rekonstruieren.',
fig('bericht','Die Kurven zeigen die Feuchte zweier Kammern. Ein Klick auf eine Messzeile öffnet die Kammer im heutigen Nest.')+
para('01  ·  Zwei Räume vergleichen','Öffne „Bericht“ und wähle im Kammerverlauf zum Beispiel Ei- und Puppenkammer. Wähle eine Befeuchtung und verschiebe den Zeitregler. Lies Temperatur und Brutbelegung vor und nach dem Ereignis ab.')+
para('02  ·  Einen Transport prüfen','Klappe einen protokollierten Transport auf. Wo lag das Ei zuvor? Welcher Zielraum wurde gewählt? Auch Temperatur und freier Platz zählen. Eine zeitliche Nähe allein erklärt die Entscheidung noch nicht.')+
tip('Der erste Besuch zeigt bis zu zwölf Stunden. Später gilt die Besuchsmarke dieses Browsers. Über „Messdaten als JSON“ kannst du den Verlauf exportieren.'))
page('Entwicklung','Vom Ei zur Arbeiterin','Markiere im Bericht ein Ei mit dem Stern. Das Merkzeichen bleibt in diesem Browser erhalten. Nach dem Schlupf führt der Lebenslauf zur einzelnen Arbeiterin.',
duo(fig('eier','01   Eier liegen als helle Gruppe am Boden.'),fig('larve','02   Die Larven sind größer und deutlich gerippt.'))+
duo(fig('puppen','03   Die Puppen liegen in länglichen Kokons.'),fig('pflege','04   Arbeiterinnen kontrollieren die Brut.'))+
para('Mit der Kamera näher heran','Öffne „Brutkammer“ und wähle ein verfügbares Stadium. Wenn gerade eine Arbeiterin pflegt oder trägt, kannst du ihr über „Brutpflege“ folgen. Die Bilder oben zeigen verschiedene Tiere aus dem Modelllauf.')+
para('Wenn die Kammer leer ist','In der Ansicht „Große Kolonie“ kannst du alle drei Stadien sofort ansehen. Die Vorschau mit 80 Arbeiterinnen verändert deinen Spielstand nicht.')+
tip('Ein Tag dauert 24 Stunden. Wie schnell sich ein Ei entwickelt, hängt im Modell unter anderem von Kammerwärme und Versorgung ab. Larven können bis zum Frühjahr ruhen.'))
page('Ausbau','Mehr Platz unter der Erde','Am Eingang wächst ein kleiner Fächer aus Erde. Er verrät, dass Arbeiterinnen weitere Abschnitte der beiden vorgezeichneten Gänge freigelegt haben.',
fig('gang','März im warm gestarteten Modelllauf. In den unteren Kammern liegt bereits Brut.')+
duo(fig('aushub','Aushub am Nesteingang im Modelllauf.'),fig('heide','Heidearena in der Ausbauvorschau.'))+
duo(para('Wer gräbt wann?','Der erste Gang kommt ab 60 Arbeiterinnen oder 40 Bruttieren infrage. Beim zweiten sind es 150 oder 80. Auch Gesundheit, Wasser und Feuchte müssen passen.'),para('Eine Arena anschließen','Über „Becken“ koppelst du die Heide an die Wiese. Vor dem Abkoppeln bei belegten Wegen „Arena räumen“ wählen und die Rückkehr der Tiere abwarten.')))
const x=i=>48+49*i,y=n=>286-n*.415
const line=(series,color)=>`<polyline fill="none" stroke="${color}" stroke-width="4" points="${series.map((r,i)=>x(i)+','+y(r[3])).join(' ')}"/>`+series.map((r,i)=>`<circle cx="${x(i)}" cy="${y(r[3])}" r="5" fill="${color}"/>`).join('')
const chart=`<svg viewBox="0 0 680 340" aria-label="Arbeiterinnen an den Monatsenden, Höchstwerte im September mit 584 und 219">
${[0,150,300,450,600].map(n=>`<path stroke="#cdd4c6" d="M48 ${y(n)}H650"/><text text-anchor="end" x="37" y="${y(n)+5}">${n}</text>`).join('')}
${months.map((m,i)=>`<text x="${x(i)}" y="316" text-anchor="middle">${m}</text>`).join('')}
${line(a,'#ae4e1b')}${line(b,'#006958')}
<text x="489" y="28" fill="#ae4e1b">584</text><text x="490" y="179" fill="#006958">219</text></svg>`
page('Modelljahr 2027','Zwei Wege in den Winter','Beide Kolonien beginnen mit 20 Arbeiterinnen. Ende September liegen 365 Tiere zwischen ihnen. Der Unterschied beginnt schon im ersten Winter.',
`<div class="legend"><strong>Arbeiterinnen</strong> <b style="color:#ae4e1b">● Warmer Start</b> <b style="color:#006958">● Winterstart</b></div>`+chart+
duo(para('Warmer Start','Die Kopie vom 31. Dezember 2026 enthält zwei Eier. Für diese Kolonie ist die erste Winterruhe einmalig verschoben. Bis zum 1. Juni bleibt das Nest im Aufbau.'),para('Winterstart','Die zweite Kolonie entsteht am selben Kalendertag mit der Standardfunktion. Sie startet ohne Brut und mit Winterreserven. Erst im Mai sehen wir Eier.'))+
para('Was in beiden Läufen gleich blieb','Alle sechs Stunden prüfte ein Skript die Vorräte. Es füllte die Schale unter 45 % und die Tränke unter 40 % auf und befeuchtete das Nest unter 62 %. Es gab keinen Zusatztropfen und keine Heidearena. Im normalen Spiel liegt die Pflege bei dir.')+
tip('<b>Ein Szenario für die Simulation.</b> Die Kolonien haben verschiedene Ausgangsdaten und Zufallsverläufe. Die Kurven zeigen zwei mögliche Verläufe. Sie erlauben keine Vorhersage für deine Kolonie oder für reale Tiere.'))
page('Januar bis April','Wenn das Nest warm bleibt','Am 31. Januar liegen im warmen Nest schon 54 Eier und 15 Larven. Die Zahl der Arbeiterinnen steht immer noch bei 20. Wer nur sie zählt, übersieht die erste Wachstumsphase.',
duo(fig('brut','Januar · Der erste untere Gang ist fertig.'),fig('februar','Februar · Nun gibt es auch 31 Puppen.'))+
fig('april','April · Zwischen den Brutgruppen laufen die Arbeiterinnen durch die ausgebauten Gänge.')+
duo(para('Der erste Zuwachs','Ende Februar zählen wir 27 Arbeiterinnen. Bis Ende März steigt die Zahl auf 99, bis Ende April auf 203. In dieser Zeit sind alle Brutstadien gleichzeitig zu sehen.'),para('Im zweiten Nest','Die Vergleichskolonie startet im April mit der Erwärmung. Ende April ist die Ruhe vorbei, die erste Eiablage lässt noch auf sich warten. Die Reserven liegen bei 28 %.')))
page('Mai bis August','Die Schale leert sich schneller','Im Mai hat die warm gestartete Kolonie bereits 298 Arbeiterinnen. Im Juli muss das Skript bei jeder der 124 Kontrollen Futter nachlegen. Eine volle Schale hält jetzt viel kürzer.',
fig('august','Ende August · Im warm gestarteten Nest umringen viele Arbeiterinnen die Königin.')+
duo(fig('sommer','Juli · 73 Eier, 43 Larven und 69 Puppen.'),fig('eingang','Juli · Beide Gänge sind ausgebaut.'))+
para('Das zweite Nest holt auf','Nach dem Winterstart sinkt die Zahl zunächst auf 16 Arbeiterinnen im Juni. Gleichzeitig liegen schon 126 Bruttiere im Nest. Ende Juli sind 60 Arbeiterinnen da, im August bereits 159.')+
tip('<b>Grenze des Tests</b> · Der bisherige Leistungstest der 3D-Ansicht reicht bis 250 Arbeiterinnen. Die höheren Zählwerte stammen aus der Modellrechnung. Die Bildrate auf deinem Gerät kann abweichen.'))
page('September bis Dezember','Die Larven bleiben','Ende September liegen im warm gestarteten Nest 95 Larven, aber keine Eier und keine Puppen mehr. Bis Dezember bleibt diese Zahl gleich. Was verändert sich trotzdem?',
duo(fig('herbst','September · Die Larven ruhen in Gruppen.'),fig('dezember','Dezember · Die Königin in der Winterruhe.'))+
para('Weniger Arbeiterinnen','Im September liegt der höchste Monatswert bei 584. Bis Ende Dezember sinkt er auf 475. Die Lebenszeit einzelner Tiere endet auch in der Ruhe, während keine neuen Arbeiterinnen nachrücken.')+
para('Kalender und Verhalten vergleichen','Schon Ende Oktober zeigt der Jahresvergleich in beiden Läufen Ruhe an. Die Kalenderphase heißt zu diesem Zeitpunkt noch „Herbst“. Entscheidend für die Aktivität ist die modellierte Wärme im Nest.')+
para('Die Reserven verfolgen','In beiden Läufen sinken die Körperreserven von 100 % Ende September auf rund 72 % Ende Dezember. Im zweiten Nest überwintern 85 Larven mit 193 Arbeiterinnen. Im Frühjahr können sich die Larven weiterentwickeln.')+
tip('<b>Dein Wintercheck</b> · Prüfe Tränke, Nestfeuchte und Reserven. Vergleiche den letzten aktiven Tag mit einer Woche in Ruhe. Der Wasserverbrauch geht zurück, läuft aber weiter.'))
page('Messblatt','Alle zwölf Monate','Die Zahlen stammen vom ersten Kontrollzeitpunkt am letzten Tag des Monats. Die Startzeile zeigt den jeweiligen Ausgangsstand am 31. Dezember 2026.',
`<table><thead><tr><th></th><th colspan="4">Warmer Start</th><th colspan="4">Winterstart</th></tr><tr><th>2027</th>${'<th>Arb.</th><th>Eier</th><th>Larv.</th><th>Pup.</th>'.repeat(2)}</tr></thead>
<tbody>${months.map((m,i)=>'<tr><th>'+m+'</th>'+[...a[i].slice(3,7),...b[i].slice(3,7)].map(n=>'<td>'+n+'</td>').join('')+'</tr>').join('')}</tbody></table>`+
`<p class="small">Arb. = Arbeiterinnen, Larv. = Larven, Pup. = Puppen. Die Königin wird separat gezählt.</p>`+
para('Nachrechnen','Im Projektordner startet <code>node scripts/jahr.mjs</code> den reproduzierbaren Winterstart. Mit dem Pfad zu einer eigenen Sicherung als Argument berechnet das Skript den Verlauf dieser Kopie. Es schreibt die Monatswerte ins Terminal. Die Simulation rechnet jede Minute einzeln nach.')+
tip(`Die beiden CSV-Dateien enthalten auch Reserven, Ausbau und die kumulierten Pflegeaktionen. ${link('docs/Aufbau.csv','Warmer Start')} · ${link('docs/Winterstart.csv','Winterstart')} · ${link('scripts/jahr.mjs','Skript')}`))
page('Technik','Welches Gerät passt zu dir?','Wenn du die Kolonie abends am Laptop besuchst, kannst du alles auf diesem Rechner betreiben. Ein gemeinsamer Server ist praktisch, wenn mehrere Geräte dieselbe Kolonie zeigen sollen.',
`<div class="devices"><img src="../output/apps/mac.png" alt="Mac-App"><img src="../output/apps/m0.png" alt="iPhone-App"></div><p class="small">Die vorhandenen Apple-Clients lesen beide denselben Stand über private Verbindungen.</p>`+
para('Ein Rechner und ein Browser','Im frischen Klon legt <code>npm start</code> nach der Gründung den Spielstand unter <code>data/kolonie.json</code> an. Sichere bei beendetem Prozess auch die zugehörige Datei mit der Endung <code>.observations.gz</code>. Der Berichtsexport allein reicht für eine Wiederherstellung nicht.')+
para('Ein Rechner für mehrere Geräte','Der Referenzaufbau nutzt einen Raspberry Pi. Ein vorhandener Linux-Rechner kann nach Anpassung dieselbe Rolle übernehmen. Für ein NAS musst du unter anderem Laufzeit, Speicherort und Zugriffsrechte klären. Nur ein Prozess darf den Spielstand schreiben.')+
tip(`Halte den lokalen Server privat. Im ${link('docs/System.md','Technikleitfaden')} findest du die Pfade, den SSH-Zugang für den Mac und die lokale Konfiguration für das iPhone.`))
page('Mit deiner KI','Dein eigener Morgenbericht','Was möchtest du als Erstes wissen, wenn du morgens nach dem Nest schaust? Formuliere diese Frage für deine KI und gib ihr eine eigene Arbeitskopie des Projekts.',
fig('anlage','Die Ausgangsanlage mit zwei Becken. Dein erstes eigenes Projekt kann eine zweite Ansicht derselben Kolonie sein.')+
`<blockquote>„Ich nutze einen Laptop. Lies README.md und docs/System.md. Baue mir eine lokale Ansicht, die seit gestern geschlüpfte Arbeiterinnen und den Wasserverbrauch zeigt. Verwende die Demo, kennzeichne fehlende Daten und teste die Ansicht ohne laufenden Pi.“</blockquote>`+
para('So prüfst du das Ergebnis','Öffne Demo und neue Ansicht nebeneinander. Vergleiche denselben Zeitraum. Fülle die Tränke auf und prüfe, ob der berechnete Verbrauch plausibel bleibt. Beim Stoppen der Demo sollte die Anzeige den Verbindungsverlust melden.')+
`<div class="qr"><img src="bilder/github.png" alt="QR-Code zum Repository"><div><h2>Hol dir den Code auf GitHub</h2><a href="${repo}">github.com/MichaelHein65/Formica</a><p class="small">Eigener Quellcode unter MIT · 3D-Ansichten aus Formica</p></div></div>`)
const css=`
@page{size:A4;margin:0}
@font-face{font-family:Lora;src:url(../node_modules/@fontsource/lora/files/lora-latin-500-normal.woff2)}
@font-face{font-family:Manrope;src:url(../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2);font-weight:200 800}
*{box-sizing:border-box}
body{margin:0;background:#d3d8d1;color:#203a31;font:500 17px/1.49 Manrope,Arial,sans-serif}
section{width:210mm;height:296.8mm;margin:auto;position:relative;background:#faf9f2;break-after:page;padding:42px 54px 74px}
section:last-child{break-after:auto}
header,footer,.index,.logo,.legend,.devices,.qr{display:flex;align-items:center;justify-content:space-between}
header,footer,.index{letter-spacing:1.75px;text-transform:uppercase;font-size:13px;font-weight:800}
header{border-bottom:1px solid #bec9bc;padding-bottom:14px;color:#884415}
header span,.logo{font:500 27px Lora,serif;color:#153a2b;text-transform:none;letter-spacing:-.7px}
footer{bottom:32px;left:54px;right:54px;position:absolute;border-top:1px solid #bcc5b8;padding-top:13px;color:#4f6655}
footer b{font-size:15px}
h1,h2,p,figure,pre{margin:0}
h1{font:500 42px/1.15 Lora,serif;margin:26px 0 15px;letter-spacing:-1.3px}
.lead{font-size:19px;line-height:1.45;margin-bottom:23px}
article{display:flex;flex-direction:column;gap:21px}
h2{font-size:20px;line-height:1.25;color:#0f523d;font-weight:800;margin-bottom:7px}
.duo{display:grid;grid-template-columns:1fr 1fr;gap:22px}
figure img{width:100%;display:block}
article>figure img{max-height:368px;object-fit:cover}
article>figure img[src*="start."],article>figure img[src*="versorgung."],article>figure img[src*="bericht."]{max-height:394px;object-fit:contain;background:#101511}
figcaption,.small{font-size:14px;color:#466251;margin-top:8px;line-height:1.42}
aside,blockquote{background:#e5eee3;padding:17px 21px;border-left:4px solid #568365;font-size:16px}
blockquote{margin:0;background:#f6e8d1;border-color:#ae551e;font:500 20px/1.42 Lora,serif}
a{color:#006550;text-underline-offset:3px}
pre{background:#112e24;color:#fff4d9;padding:16px 21px;font:16px/1.45 monospace}
code{font:15px monospace}
.legend{font-size:16px}
article svg{font:600 14px Manrope}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:16px}
th,td{text-align:right;padding:7px 10px;border-bottom:1px solid #d5dacd}
thead tr:first-child th{text-align:center;background:#184537;color:white}
thead tr:first-child th:nth-child(2){background:#934619}
th:first-child{text-align:left}
tbody tr:nth-child(odd){background:#edf1e8}
td:nth-child(2),td:nth-child(6){font-weight:800;color:#9e451b;border-left:1px solid #d0d5c9}
td:nth-child(6){color:#005d49}
.devices img{width:76%;height:326px;object-fit:contain}
.devices img+img{width:24%}
.qr{justify-content:flex-start;gap:22px}
.qr img{width:124px}
.cover{background:#112b21;color:#fff6e3;padding-top:60px}
.cover footer,.cover .logo{color:#f5ca87;border-color:#59715e}
.logo{justify-content:flex-start;gap:11px;font-size:35px}
.cover h1{font-size:81px;line-height:1.05;letter-spacing:-3px;margin:55px 0 26px}
.cover p{font-size:21px;line-height:1.45}
.cover img{display:block;width:calc(100% + 108px);height:426px;object-fit:cover;margin:40px -54px 37px}
.index{font-size:13px;letter-spacing:1.15px}
.index b{color:#f5ca87}
body{font-size:16px;line-height:1.43}
h1{font-size:40px;margin:21px 0 12px}
h2{font-size:19px;margin-bottom:6px}
.lead{font-size:18px;margin-bottom:19px}
article{gap:16px}
article>figure img{max-height:341px}
aside{font-size:15px;padding:14px 18px}
section:nth-child(2) article>h2{margin-bottom:-10px}
section:nth-child(10) article>figure img,section:nth-child(14) article>figure img{max-height:291px}
th,td{padding:5px 10px}
table{font-size:15px}
blockquote{font-size:19px}
@media screen{section{margin:26px auto;box-shadow:0 12px 40px #223a3122}}
`
const html='<!doctype html><html lang="de"><meta charset="utf-8"><title>Formica · Ein Jahr unter der Erde</title><style>'+css+'</style><body>'+docs.join('')+'</body></html>'
mkdirSync('output/pdf',{recursive:true})
write('docs/Handbuch.html',html)
const browser=await chromium.launch({channel:'chrome'})
try{
const view=await browser.newPage()
await view.route('http://formica.local/**',route=>route.fulfill({path:new URL(route.request().url()).pathname.slice(1)}))
await view.goto('http://formica.local/docs/Handbuch.html')
await view.emulateMedia({media:'print'})
const gaps=await view.evaluate(async()=>{
  await document.fonts.ready
  for(const img of document.images){
    await img.decode()
    if(img.naturalWidth<=850)continue
    const canvas=document.createElement('canvas')
    canvas.width=Math.min(img.naturalWidth,Math.ceil(img.width*2))
    canvas.height=Math.round(img.naturalHeight*canvas.width/img.naturalWidth)
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
    img.src=canvas.toDataURL('image/jpeg',.91)
    await img.decode()
  }
  return [...document.querySelectorAll('footer')].map(e=>Math.floor(e.getBoundingClientRect().top-e.previousElementSibling.getBoundingClientRect().bottom))
})
console.log('Platz vor den Fußzeilen',gaps)
if(gaps.some(n=>n<10))throw Error('Umbruch prüfen')
await view.pdf({path:'output/pdf/Formica-Handbuch.pdf',printBackground:true,preferCSSPageSize:true,outline:true,tagged:true})
}finally{await browser.close()}
