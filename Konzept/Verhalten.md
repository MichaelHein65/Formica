# Verhalten der Kolonie

## Beobachten

**Erkundung** wählt bevorzugt eine aktive Kundschafterin. **Sammlerin folgen** bevorzugt Tiere auf einem Futtergang. Bei Ruhe oder ohne passende Mission kann die Kamera eine andere Arbeiterin zeigen. Unter **Aktivität** im Koloniepanel lässt sich eine einzelne Arbeiterin anhand ihrer Nummer verfolgen. Das Beobachten löst keinen Einsatz aus.

Die Kamera zeigt das aktuelle Verhalten. Unter dem Terrarium stehen Alter seit dem gespeicherten Geburts- oder Einzugszeitpunkt, Ausflüge, Energie, Hunger, Erkundungsneigung und Kropffüllung. Die Aktivitätsliste zeigt eine Momentaufnahme. Die Zahl der erkundeten Orte zählt erreichte Knoten an der Oberfläche, einschließlich der Übergänge. Das Tagebuch hält die ersten Entdeckungen ausgewählter Orte fest.

**Duftspuren** blendet goldene Markierungen entlang genutzter Wegabschnitte ein. Je stärker die Spur, desto deutlicher wird sie dargestellt. Nach einer längeren Sammelpause kann die Ansicht leer sein.

![Fünf Arbeiterinnen einer getrennten Testkolonie an der Futterschale](Futterstelle-Testkolonie.jpg)

## Entscheidungen auf dem Pi

Der Pi speichert individuelle Eigenschaften, laufende Wege und Pausen, Ladung, Erinnerung an erfolgreiche Futterwege und bekannte Sackgassen. Beim Einzug in die neue Version beginnen Erinnerungen und Ausflugszähler neu. Die bestehende Kolonie behält ihre Zeit, Vorräte, Brut und Lebensläufe. Das zweite Becken gilt beim ersten Erkunden als neues Gebiet.

In jeder Simulationsminute werden abgeschlossene Vorgänge verbucht und verfügbare Arbeiterinnen neu eingeteilt. Der Browser spielt die zeitlich geplanten Bewegungen sekundengetreu entlang der Weglängen ab. Alle Entscheidungen verwenden einen gespeicherten Zufallszustand für das Verhalten. Das biologische Modell hat einen eigenen Zufallszustand.

Eine Erkundung kann Umwege, kurze Untersuchungen, einen Abstecher in eine Sackgasse und eine Rückkehr ohne Ladung umfassen. Eine Kundschafterin kann die vorhandene Schale von unterschiedlichen Seiten erreichen. Eine ergiebige Aufnahme führt zu einer Duftspur auf dem Rückweg. Der Weg kann im individuellen Gedächtnis bleiben. Bei geeigneten Abzweigungen bevorzugen andere Sammlerinnen stärker markierte Wege. Im Modell halbiert sich die Intensität ohne erneute Markierung alle 18 Minuten.

Bei Begegnungen können Tiere einander betasten oder putzen. Beim Futtertausch wandert ein Anteil aus einem Kropf in den anderen. Die Summe folgt der bisherigen Verbrauchsbilanz. Die Königin erhält bei Bedarf eine gesonderte Mahlzeit. Pflegerinnen tragen Brut zwischen Ablage und Kammer. Die Pflegerinnen vergleichen das Klima und den Platz in allen erschlossenen Brutkammern. Anfallende Abfälle werden zum Ablageplatz an der Oberfläche gebracht.

## Aktivität und Grenzen

Für 20 Arbeiterinnen werden wechselnde Zielzahlen für Außeneinsätze verwendet. In der Ruhephase sind es 0–1, bei guter Versorgung 0–3, beim Erkunden 1–4, nach einem Futterfund 2–6, beim ersten Erschließen des zweiten Beckens 2–7 und bei ausgeprägtem Mangel 3–8. Für das Auffüllen der Vorräte sind 2–5 vorgesehen. Aktive Wege durch die Nestgänge, Ruhezeiten, laufende Rückwege und Erschöpfung können die tatsächlich sichtbare Anzahl verändern. Es handelt sich um Spielparameter. Das Zeitmodell bleibt bei einer realen Sekunde pro Simulationssekunde.

Das Wegenetz deckt die Gänge und beide Becken ab. Die Tiere können entlang der Glasscheiben, durch Pflanzenbereiche, über Steine und Moos sowie auf ausgewählte Äste laufen. Das Gelände wird aus den 3D-Flächen abgetastet. Einzelne Blätter, senkrechte Glasflächen und beliebige Punkte zwischen den Wegen sind keine eigenständigen Laufziele. In engen Passagen sind Überschneidungen möglich. Für die Schale gibt es acht Plätze. Freie Platzierung neuer Futterstellen und weitere ankoppelbare Becken bleiben Erweiterungen.

Die echte Kolonie nutzt das Verhaltensmodell. **Große Kolonie** bleibt eine getrennte, vereinfachte Grafikvorschau. Die Vorschau zeigt 80 Arbeiterinnen, 16 Eier, 19 Larven und 15 Kokons. Die Ausbauvorschau zeigt 250 Arbeiterinnen, die angekoppelte Heidearena und zwei weitere Kammern. Die eigene Kolonie nutzt dynamisch wachsende Grafikpuffer. [Becken und Grabverhalten](Ausbau.md) Die Anzahl der dargestellten Bruttiere passt sich dem Spielstand an. Für Körperpflege, Wasseraufnahme und die Verteilung der Vorräte gelten vereinfachte Regeln. Das Wasser wird weiterhin anhand der Koloniegröße bilanziert.

## Technische Prüfung

`npm test` prüft unter anderem die Erkundung beider Becken, Kletterwege, Aufgabentausch, getrennte Futterplätze, Vorratsbilanz, Bruttransport, Duftabbau und die Übereinstimmung von Nachlauf und Minutenschritten. `npm run test:ui` prüft auch das Beobachten einzelner Tiere. Nach Änderungen an den Geländeformen oder den Oberflächenknoten erzeugt `node test/bake.js` mit Chrome und Three.js neue Höhenprofile in `web/relief.js`. Server und Browser benötigen die gleichen Versionen des Wegenetzes und seiner Profile.

## Kammerklima

Die sechs Räume des Anfangsnests haben eigene Temperatur- und Feuchteverläufe. Tiefe Kammern reagieren gedämpft und zeitversetzt auf den Tagesgang. In der Nähe der Königin wirkt die Befeuchtung schneller als am entfernten Nestende. Die Prozentwerte sind lokale Feuchtewerte im Modell. Die zwei unteren Kammern kommen erst nach Abschluss der jeweiligen Grabung hinzu.

Als Ablageplätze dienen die Eikammer, die Larvenkammer, die Puppenkammer und die fertig ausgebauten unteren Brutkammern. Der Kammername beschreibt die typische Nutzung. Auch ein Ei kann vorübergehend in der Puppenkammer liegen.

| Stadium | Zieltemperatur im Modell | Zielfeuchte im Modell |
| --- | ---: | ---: |
| Ei | 22 °C | 73 % |
| Larve | 23 °C | 68 % |
| Puppe | 23,5 °C | 59 % |

Die Simulation addiert die quadrierten Abweichungen vom Ziel, geteilt vor dem Quadrieren durch 2 °C bzw. 6 Feuchtepunkte. Ab dem 25. Bruttier erhöht jedes weitere den Wert um 0,16. Kleinere Werte sind günstiger. Für eine Umlagerung muss ein anderer Platz mindestens 15 Minuten lang einen Vorteil von mindestens 0,5 haben. Frisch gelegte Eier dürfen sofort abgeholt werden. Die Pflege eines Geleges hat Vorrang vor einem Transport. Beim Absetzen wechselt der gespeicherte Standort. Das Tagebuch fasst häufige Umlagerungen zusammen.

Die Zahlen sind Spielparameter für *Lasius niger*. Der Transport entlang eines Temperaturgefälles wurde beispielsweise bei Feuerameisen untersucht ([Penick und Tschinkel, 2008](https://www.bio.fsu.edu/~tschink/publications/Thermoregulatory%20brood%20transport%20Penick%20and%20Tschinkel%202008.pdf)). Die Zielwerte in der Tabelle sind eigene Modellannahmen.

## Brut beobachten

Die Taste **Brutkammer** zeigt die aktuelle Verteilung. Die drei Tasten im Bild führen direkt zur jeweiligen Entwicklungsstufe. Eier haben eine glatte, glänzende Oberfläche. Das Larvenmodell wächst mit dem simulierten Entwicklungsfortschritt. Die Puppen liegen in hellen Kokons mit einer feinen Faserstruktur. Vorbild für die äußere Form der Larven und Kokons ist die [Artbeschreibung von Lasius niger bei NatureSpot](https://www.naturespot.org/species/small-black-ant). Körpermaße, Haltung und Bewegungen sind angenähert.

**Brutpflege** richtet die Kamera auf eine aktive Pflegerin. Jede Pflegeaufgabe ist über den Zeitpunkt der Eiablage einem Gelege zugeordnet. Solange eine Arbeiterin es pflegt, bleibt es für andere Pflege- und Transportaufgaben gesperrt. Während eines Transports wechselt das 3D-Modell vom Boden an die Mandibeln und wieder zurück. Die Animation der Larvenfütterung zeigt die im Ernährungsmodell bereits erfasste Versorgung. Sie löst keine zusätzliche Abbuchung von Eiweiß aus. Ohne entsprechende Versorgung entfallen Futterpartikel und Fütterungsanzeige.

In der Vorschau laufen drei vorgeführte Pflegebewegungen. In der eigenen Kolonie entscheidet das Verhaltensmodell auf dem Pi über die Aufgaben. Die Kamera kann keine Pflege auslösen.

## Zwei Futterstellen in Phase 2

Der erste angebotene Zuckertropfen aktiviert die Quellenwahl. Ein leerer Platz lässt sich mit 6,5 Modellportionen füllen. Eine Arbeiterin kann bis zu 0,65 Portionen Zucker aufnehmen. Eine Reservierung blockiert ihre Menge, beim Trinken sinkt der Füllstand. Der Rückweg führt die Ladung in denselben Vorrat wie Zucker aus der Schale. Das Angebot enthält kein Eiweiß.

Bei Zuckerbedarf erkunden Sammlerinnen den noch unentdeckten Tropfen mit einer Wahrscheinlichkeit von 6 bis 26 Prozent je geeigneter Wahl, abhängig von der Erkundungsneigung. Nach der Entdeckung bekommt jede Quelle das Gewicht 1, plus 2 bei persönlicher Wegerinnerung und bis zu 2 für die stärkste angrenzende Spur. Der Anteil am gemeinsamen Gewicht bestimmt die Wahl. Das Modell kennt die verfügbaren Mengen schon bei der Auftragsplanung. Ein leerer Ort wird deshalb seltener aufgesucht als bei rein lokaler Wahrnehmung.

Die [Forschungsidee aus der Übergabe](Formica-Uebergabe.md#6--eine-zweite-futterstelle-im-moos) trennt Markierungswahrscheinlichkeit und Intensität. Nach der ersten Tropfengabe wird für neue Aufträge an beiden Quellen beim Aufbruch eine Zufallszahl reserviert. Beim Trinken entscheidet das vor der Aufnahme verfügbare Volumen über die Markierung. Die Wahrscheinlichkeit beträgt 0,15 plus 0,70 mal den auf 1 begrenzten Quotienten aus Portionen und 6,5. Die Einzelstärke beträgt 0,12 plus 0,004 je Arbeiterin, insgesamt höchstens 0,48. Die Übertragung auf die gemischte Schale, die Zahlenwerte und die Weggewichte sind Modellannahmen. Die Kolonie ohne zusätzliche Futterstelle behält die bisherige Regel.

Der Bericht zählt Lieferungen mit tatsächlich eingetroffener Ladung und zeigt die im Auftrag vermerkte Markierung. Ein Quellenwechsel ist der Wechsel zwischen zwei erfassten Zuckerlieferungen desselben Tieres. Dazwischen können andere Ausflüge liegen. Der Bericht misst weder alle Besuche noch die Herkunft eines später weitergegebenen Zuckertropfens.
