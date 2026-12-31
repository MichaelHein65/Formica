import {handbook,publish} from './handbook-layout.mjs'
const {repo,link,fig,duo,para,tip,docs,page,a,b,months,mark,chart}=handbook('en')
docs.push(`<section class="cover"><div class="logo">${mark} Formica</div>
<h1>A Year<br>Underground</h1>
<p>One queen, twenty workers and two eggs.<br>What will the nest look like next winter?</p>
<img src="bilder/blick.jpg" alt="The queen and workers in the 3D nest">
<div class="index"><b>02</b> Getting started <b>08</b> Two colonies <b>13</b> Your own setup</div>
<footer><span>A guide to the real-time simulation</span><b>2027</b></footer></section>`)
page('Getting started','Your first nest','Try the demo to feed the colony, explore the chambers and read the report. The interface is in German. This guide pairs English instructions with the labels you’ll see on screen.',
fig('start','The demo colony in a browser. The nest is under the root on the left. The meadow is on the right.')+
`<h2>Run the demo</h2><p>You’ll need Git, Node.js 18 or later with npm, and a browser that supports WebGL 2. Open a terminal and run these commands in order.</p>
<pre>git clone ${repo}.git
cd Formica
npm ci
npm run demo</pre>
<p>Open <a href="http://127.0.0.1:48974">127.0.0.1:48974</a>. The colony already has two days of history. Press Ctrl+C in the terminal to stop the demo. You’ll get a fresh colony next time.</p>`+
tip('<b>To keep your own colony,</b> run <code>npm start</code> in a fresh clone, open <a href="http://127.0.0.1:4173">127.0.0.1:4173</a> and select “Kolonie gründen” (Start a colony). Your computer is all you need.'))
page('A tour of the tanks','From root to meadow','The nest chambers lie beneath the root. Workers emerge from the entrance, climb a ramp and cross a clear tube into the second tank.',
fig('wald','A cross section of the woodland tank. The queen is at the lower left, with brood chambers to her right.')+
duo(fig('rampen','A tube links the woodland and the meadow.'),fig('wiese','The meadow holds the food dish and water dispenser.'))+
duo(para('Move the camera','Drag to pan and scroll to zoom. Right-drag to rotate. Select “Übersicht” (Overview) to see both tanks again.'),para('Follow a worker','Select “Sammlerin folgen” (Follow a forager) or pick a worker under “Aktivität” (Activity). You’ll see her rest as well as work.')))
page('Colony care','What does the colony need?','An empty dish tells you it’s time to put out more food. To find out whether the queen is hungry, check the food already stored in the nest and when she last ate.',
fig('versorgung','The demo shows an empty dish. Open “Pflege” (Care) and select “Füttern” (Feed) to refill it.')+
duo(fig('schale','Preview of a forager at the dish.'),fig('wasser','The water dispenser has its own level indicator.'))+
duo(para('Food and water','Check the first alert. The dish supplies sugar and protein. A drop on the moss adds sugar only. Refill the water dispenser separately.'),para('Moisture','Select “Befeuchten” (Mist the nest). Water reaches each chamber at a different time. Check the chamber history later to see how far it spread.')))
page('Observations','What happened overnight?','An egg is in a different chamber this morning. Did a worker move it after you misted the nest? The report lets you retrace the sequence of events.',
fig('bericht','The lines show moisture in two chambers. Click either reading to see that chamber in the nest today.')+
para('01  ·  Compare two chambers','Open “Bericht” (Report). Under “Kammerverlauf” (Chamber history), select the egg and pupal chambers. Choose a misting event and move the time slider. Compare the temperature and brood counts before and after the event.')+
para('02  ·  Examine a move','Expand a recorded transfer. Where was the egg before the move? Which chamber did the worker choose? Timing alone can’t tell you why she moved it. Temperature and available space also influence her choice.')+
tip('The first report covers up to 12 hours. Later reports use the last visit recorded in this browser. Select “Messdaten als JSON” to export the observations.'))
page('Development','From egg to worker','Use the star in the report to bookmark an egg. This browser remembers your selection. Once the adult emerges, you can follow that individual worker from her life history.',
duo(fig('eier','01   The pale eggs lie in a cluster on the floor.'),fig('larve','02   The larger larvae have distinct ridges.'))+
duo(fig('puppen','03   Pupae rest in elongated cocoons.'),fig('pflege','04   Workers inspect the brood.'))+
para('Take a closer look','Open “Brutkammer” (Brood chamber) and select an available stage. When a worker tends or carries brood, “Brutpflege” (Brood care) lets you follow her. These images show different individuals from the simulation.')+
para('If the chamber is empty','Choose “Große Kolonie” (Large colony) to see all three stages at once. The preview has 80 workers and leaves your saved colony untouched.')+
tip('A day lasts 24 hours. In the model, chamber temperature and nutrition affect development. Larvae can remain dormant until spring.'))
page('Expansion','More room underground','Look for a small fan of soil at the nest entrance. It grows as workers dig out new sections of two tunnels along predefined paths.',
fig('gang','March in the warm-start simulation. The lower chambers already hold brood.')+
duo(fig('aushub','Excavated soil at the nest entrance.'),fig('heide','The heath arena in the expansion preview.'))+
duo(para('When do workers dig?','The first tunnel requires 60 workers or 40 brood items. The second requires 150 or 80 respectively. Health, water and moisture also matter.'),para('Add a tank','Use “Becken” (Tanks) to connect the heath to the meadow. Before disconnecting a busy route, select “Arena räumen” (Clear arena) and wait for the workers to return.')))
page('2027 simulation','Two paths to winter','Both colonies begin with 20 workers. By the end of September, one has 365 more workers than the other. The difference starts in their first winter.',
`<div class="legend"><strong>Workers</strong> <b style="color:#ae4e1b">● Warm start</b> <b style="color:#006958">● Winter start</b></div>`+chart+
duo(para('Warm start','A copy of the colony saved on December 31, 2026 already has two eggs. This colony skips its first winter rest. Its nest stays warm until June 1.'),para('Winter start','The second colony starts on the same date with the default settings. It has winter reserves and no brood. The first eggs appear in May.'))+
para('What both runs have in common','A script checked supplies every six hours. It refilled the dish below 45% and the water dispenser below 40%. It misted the nest below 62% moisture. Neither colony had a sugar drop or a heath arena. During regular play, you provide care yourself.')+
tip('<b>How to read the chart.</b> The colonies differ in their initial conditions and random events. The curves show two possible outcomes in Formica. They cannot predict how your colony or real ants will develop.'))
page('January to April','When the nest stays warm','On January 31, the warm nest already holds 54 eggs and 15 larvae. The worker count still stands at 20. If you only count workers, you’ll miss the first signs of growth.',
duo(fig('brut','January · The first lower tunnel is complete.'),fig('februar','February · There are now 31 pupae as well.'))+
fig('april','April · Workers travel between groups of brood through the new tunnels.')+
duo(para('New workers emerge','The colony has 27 workers at the end of February, 99 in March and 203 in April. You can see eggs, larvae and pupae at the same time.'),para('In the second nest','The nest starts warming in April. By the end of the month, the colony is active again. Reserves have fallen to 28% and the queen has yet to lay her first egg.')))
page('May to August','The dish empties faster','By May the warm-start colony has 298 workers. In July the script refills the food dish at every one of its 124 checks. A full dish now lasts just a few hours.',
fig('august','Late August · Workers crowd around the queen in the warm-start colony.')+
duo(fig('sommer','July · 73 eggs, 43 larvae and 69 pupae.'),fig('eingang','July · Workers have finished both tunnels.'))+
para('Growth in the second nest','The winter-start colony falls to 16 workers in June, but its nest already holds 126 eggs, larvae and pupae in total. The worker count rises to 60 in July and 159 in August.')+
tip('<b>Performance limits</b> · The 3D view has been tested with up to 250 workers. The simulation can count larger populations. Your device may render them at a lower frame rate.'))
page('September to December','The larvae stay put','At the end of September the warm-start nest has 95 larvae, with no eggs or pupae left. That count holds through December. What else changes?',
duo(fig('herbst','September · Dormant larvae lie in groups.'),fig('dezember','December · The queen during winter rest.'))+
para('Fewer workers','The highest monthly count is 584 in September. By the end of December it has fallen to 475. Individual workers still reach the end of their lives during winter rest, while no new adults emerge to replace them.')+
para('Compare the calendar with behavior','Both colonies are already resting at the end of October, even though the calendar still says autumn. Open “Jahresvergleich” (Annual comparison) to see the difference. In the simulation, nest temperature determines when activity stops.')+
para('Follow the reserves','Both colonies draw on their body reserves, dropping from 100% in September to about 72% in December. In the second nest, 85 larvae spend the winter with 193 workers. Development can resume in spring.')+
tip('<b>Your winter check</b> · Watch the water level, nest moisture and reserves. Compare the last active day with a week of rest. Water use slows down but continues through winter.'))
page('Monthly record','All twelve months','Each row shows the first check on the last day of the month. The starting values come from December 31, 2026.',
`<table><thead><tr><th></th><th colspan="4">Warm start</th><th colspan="4">Winter start</th></tr><tr><th>2027</th>${'<th>Workers</th><th>Eggs</th><th>Larvae</th><th>Pupae</th>'.repeat(2)}</tr></thead>
<tbody>${months.map((m,i)=>'<tr><th>'+m+'</th>'+[...a[i].slice(3,7),...b[i].slice(3,7)].map(n=>'<td>'+n+'</td>').join('')+'</tr>').join('')}</tbody></table>`+
`<p class="small">Worker counts exclude the queen. Brood counts are split by stage.</p>`+
para('Run the comparison yourself','From the project directory, run <code>node scripts/jahr.mjs</code> to reproduce the winter start. To try your own colony, pass the path to a copy of your save file as an argument. The script advances the model minute by minute and prints monthly values in the terminal.')+
tip(`The CSV files include reserves, excavation progress and cumulative care actions. ${link('docs/Aufbau.csv','Warm start')} · ${link('docs/Winterstart.csv','Winter start')} · ${link('docs/Year.md','Column guide')} · ${link('scripts/jahr.mjs','Script')}`))
page('Your setup','Which device fits your routine?','If you check the nest on your laptop in the evening, run everything there. A shared server makes sense when several devices need to show the same colony.',
`<div class="devices"><img src="../output/apps/mac.png" alt="Mac app"><img src="../output/apps/m0.png" alt="iPhone app"></div><p class="small">The Mac and iPhone apps read the same colony over private connections.</p>`+
para('One computer and a browser','In a fresh clone, run <code>npm start</code> and start a colony. Formica saves it in <code>data/kolonie.json</code>. Stop the process before backing up that file and its companion ending in <code>.observations.gz</code>. The report export alone cannot restore the colony.')+
para('One computer for several devices','The original setup uses a Raspberry Pi. You can adapt it to a Linux computer you already own. For a NAS, check Node.js support, storage paths and access permissions. Only one process should write to a save file.')+
tip(`Keep your server private. The ${link('docs/Setup.md','setup guide')} covers file paths, SSH access for the Mac and local configuration for the iPhone.`))
page('Working with AI','Your own morning report','When you look at the nest each morning, what do you want to know first? Give your AI assistant a working copy of the project and ask it to build a view that answers your question.',
fig('anlage','The original two tanks. A second view of this same colony makes a good first project.')+
`<blockquote>“I use a laptop. Read README.en.md and docs/Setup.md. Build a local view showing how many workers emerged and how much water the colony used since yesterday. Use the demo, flag missing data and test it without a Raspberry Pi.”</blockquote>`+
para('Check the result','Open the demo and your new view side by side. Compare the same time period. Refill the water dispenser and check that consumption still makes sense. When you stop the demo, the display should tell you it lost the connection.')+
`<div class="qr"><img src="bilder/github-en.png" alt="QR code for the English project guide"><div><h2>Get the code on GitHub</h2><a href="${repo}/blob/main/README.en.md">github.com/MichaelHein65/Formica</a><p class="small">Original code under MIT · 3D views from Formica</p></div></div>`)
await publish(docs,'en')
