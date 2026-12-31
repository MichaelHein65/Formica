# Becken und Wachstum

![Ausbauvorschau mit drei Becken](Heidearena.jpg)

## Die Anlage erweitern

Das Waldterrarium mit dem Nest und die Wiesenarena mit Futter und Wasser bilden die feste Grundanlage. **Becken** zeigt die Feuchte des Nests und der einzelnen Böden. Die Werte werden getrennt gespeichert. Die Knöpfe zum Befeuchten wirken nur im jeweiligen Becken. Das Modell nimmt für Wiese und Heide unterschiedliche Verdunstungsraten an. Die relative Feuchte der beiden Böden beeinflusst die Zielwahl der Kundschafterinnen. Für die Gesundheit der Brut ist weiterhin das Nest ausschlaggebend.

**Heidearena ankoppeln** öffnet den östlichen Anschluss der Wiese. Zwei Rampen und eine Glasröhre verbinden die Becken. Die 3D-Modelle und die Wegplanung verwenden dieselben Anschlusspunkte. Die Tiere entscheiden selbst, wann sie das neue Gebiet besuchen.

![Übergang von der Wiese zur Heide](Heideuebergang.jpg)

**Arena räumen** verhindert neue Ausflüge. Bereits geplante Wege bleiben bis zum Ende des Rückwegs reserviert. Der Pi prüft bei jedem Abkoppeln, ob noch ein Tier auf die Verbindung angewiesen ist. Die Anzeige aktualisiert sich in Minutenschritten. **Ausflüge zulassen** hebt die Sperre auf. Nach dem Abkoppeln bleibt der letzte Feuchtewert der Heide gespeichert. Die feste Grundanlage bleibt verbunden.

## Grabgänge am Fenster

Arbeiterinnen beginnen bei Platzbedarf und passendem Nestklima mit dem Ausbau. Das erste Ziel wird ab 60 Arbeiterinnen oder 40 Bruttieren relevant, das zweite ab 150 oder 80. Die Werte sind Modellannahmen. Eine Arbeiterin gräbt jeweils am Ende des offenen Abschnitts. Nach 24 abgeschlossenen Einsätzen wird ein weiterer Wegpunkt zugänglich. Pro Gang sind sechs Abschnitte vorgesehen. Der Fortschritt wird gespeichert. Nach der Erschließung können Patrouillen die neuen Kammern betreten. Die Pflegerinnen berücksichtigen die neuen Räume bei der Wahl des Brutplatzes. Neben dem [Kammerklima](Verhalten.md#kammerklima) zählt auch die Belegung. Ab dem 25. Bruttier einer Kammer gewinnen freie Plätze in anderen Kammern an Gewicht.

Die zwei Gangverläufe und die Lage der Kammern sind vorgegeben. Zeit und Ausbaufortschritt hängen von der Kolonie ab. Für **Große Kolonie → Ausbau mit 250 ansehen** sind beide Kammern sofort geöffnet. Die Vorschau verändert weder Tiere noch Vorräte des eigenen Spielstands.

![Ausbauvorschau mit zwei unteren Kammern](Grabgaenge.jpg)

## Leistungsmessung

Messung am 30. Dezember 2026 mit getrennten Testkolonien. Auf dem Mac lief Chrome mit Intel UHD Graphics 630 und Metal bei 1920 × 1080. Gemessen wurden 90 Bildintervalle nach 20 Aufwärmbildern bei ruhender Kamera in der Übersicht. Die Simulation und die Bewegungen liefen dabei weiter.

| Teststand | Vorher, ms pro Bild | Nachher, ms pro Bild | Nachher, Bilder pro Sekunde |
|---|---:|---:|---:|
| 20 Arbeiterinnen | 37,22 | 31,85 | 31,4 |
| 80 Arbeiterinnen | 36,67 | 29,07 | 34,4 |
| 250 Arbeiterinnen | 38,15¹ | 22,59 | 44,3 |
| Große Vorschau mit Brut | 36,67 | 23,52 | 42,5 |
| Ausbauvorschau mit drei Becken und Brut | – | 23,52 | 42,5 |

¹ Die frühere 250er-Messung stellte nur 80 Arbeiterinnen dar. Die neue Messung umfasst alle 250. Die Zahlen schwanken mit Rechnerlast, Takt und Kamera. Die beiden Vorschauen lagen im ersten vollständigen Messlauf bei 33,4 ms für das 95. Perzentil. Ein früherer Probelauf mit der optimierten großen Vorschau lag bei 34,2 Bildern pro Sekunde. Nach Ausgabe der Tabellenwerte blieb der erste vollständige Messlauf beim Schließen des Testbrowsers hängen. Nach Anpassung des Testendes lief die Wiederholung vollständig durch. Sie erreichte in derselben Reihenfolge 58,1 / 55,7 / 59,3 / 60,0 / 54,5 Bilder pro Sekunde. Das Ziel von 30 bezieht sich auf den Durchschnitt in der Übersicht. Bei Kamerafahrten und in Nahansichten kann die Leistung abweichen.

Der Renderer aktualisiert die räumliche Ansicht bei Kamerabewegungen vollständig. Bei ruhender Kamera speichert er unbewegte Geometrie einschließlich Tiefe und Kantenglättung zwischen. Bewegte Tiere werden weiterhin in jedem Bild mit Tiefentest gezeichnet. Für diese Ebene entfällt die Mehrfachabtastung. Feine Konturen können dadurch etwas unruhiger wirken. Je nach Entfernung wechselt die Detailstufe von Königin, Arbeiterinnen und Brut. Der Platz für die Modelle wächst mit der Kolonie. Der Browser prüft zusätzlich die Lage von 120 Bruttieren auf zwei Ebenen.

| Arbeiterinnen | Pi 5 vorher, ms je Simulationsminute | Pi 5 nachher, ms je Simulationsminute |
|---|---:|---:|
| 20 | 0,197 | 0,182 |
| 80 | 0,451 | 0,658 |
| 250 | 0,839 | 0,878 |

Der Pi-Test misst die Modellberechnung ohne Dateizugriff und Netzwerk. Nach zwei Stunden Vorlauf wurden zwölf Blöcke von jeweils 60 Simulationsminuten ausgewertet. Angegeben ist der obere Median der durchschnittlichen Minutenzeiten. Die zusätzlichen Wege und Grabaufgaben erhöhen den Rechenaufwand bei 80 und 250 Tieren. Auch bei 250 lag er im Test deutlich unter der verfügbaren Minute. Der Takt der echten Kolonie bleibt bei 1:1.

Im Projektverzeichnis wiederholen mit `node test/graphics.js` auf dem Mac sowie `node test/performance.js` auf dem Pi. Die beiden Messprogramme verwenden keine gespeicherte Kolonie. Die Funktionsprüfungen laufen mit `npm test` und auf dem Mac zusätzlich mit `npm run test:ui`.
