# Das Waldterrarium

## Die erste Kammer

![Terrarium mit Beobachtungsfenster und Röhrenanschluss](Terrarium.png)

Die Simulation beginnt mit einer einzelnen frisch begatteten Königin. Der Entwurf zeigt den Moment, nachdem sie sich eingegraben hat. Die Kammer links unten ist ein mögliches Ergebnis ihrer Standortwahl. Der übrige Boden bleibt unberührt, bis die Tiere selbst weitergraben.

Die Oberfläche verbindet eine schattige Wurzel mit Moos und Farnen links und einer offenen Sandfläche rechts. Dort ist Platz für eine spätere Tränke und Futterstelle. Der verschlossene Anschluss rechts über dem Boden nimmt eine Verbindungsröhre zum nächsten Becken auf.

Unter der Oberfläche liegt eine schmale Grabzone direkt an der Frontscheibe. Die große Front und das seitliche Fenster lassen sich zur Beobachtung aufdecken. Im Bild sind beide offen. Ein Zoom verändert nur die Ansicht. Das Öffnen einer Abdeckung verändert dagegen den Lichteinfall im Nest.

## Durch die Scheibe

![Makrostudie einer einzelnen Königin in ihrer Kammer](Gruendungskammer.png)

Die Schwarze Wegameise (*Lasius niger*) dient vorläufig als visuelle Referenz. Beide Bilder zeigen die gewünschte Lichtstimmung und Materialwirkung. Die Makroansicht ist eine eigene Studie. Anatomie, Maßstab und Kammergeometrie müssen für die 3D-Modelle noch abgestimmt werden.

## Pflege und Verantwortung

Du gestaltest die Umgebung. Die Ameisen entscheiden selbst, wo sie graben, welche Wege sie nutzen und wann sie die Brut verlagern. Im Beobachtungsmodus bleibt die Scheibe frei von Markierungen. Bei Bedarf zeigt ein Pflegehinweis den betroffenen Ort, die Dringlichkeit und eine mögliche Handlung. Beim Öffnen des Hinweises fährt die Kamera zur betreffenden Stelle.

| Situation | Beispiel für einen Hinweis |
| --- | --- |
| Gründung, stabile Bedingungen | Die Feuchtigkeit an der Gründungskammer ist stabil. Lass die Abdeckung geschlossen. |
| Wasser wird knapp | Die Tränke rechts auf der Sandfläche ist fast leer. Fülle sie heute nach. |
| Futter fehlt | Die Arbeiterinnen suchen am leeren Futterplatz. Prüfe den Vorrat und biete frisches Futter an. |
| Akuter Wassermangel | Die Tränke ist leer und die Nestfeuchte sinkt weiter. Fülle die Tränke jetzt auf und prüfe die Nestbefeuchtung. |

Hinweise richten sich nach dem Entwicklungsstand und den beobachteten Bedingungen. Dringlichkeiten und Zeitangaben sind Entwurfsbeispiele. Auch längere Phasen ohne Handlungsbedarf gehören dazu. Das Programm übernimmt keine Pflege. Läuft die Simulation auf dem Raspberry Pi weiter, können sich Engpässe auch bei ausgeschaltetem Mac verschärfen und zum Verlust der Kolonie führen.

[Verwendete Bildprompts](Bildprompts.md)

## Die große Kolonie

![Das ausgebaute Waldterrarium mit angeschlossener Wiesenarena](Grosse-Kolonie.png)

Die transparente Röhre verbindet das Waldterrarium oberhalb der Erde mit der Wiesenarena. Dort liegen Futter und Tränke. Im ursprünglichen Becken ist der Bau durch das große Frontfenster sichtbar. Die hellen Bruthaufen bilden einen Kontrast zu den dunklen Arbeiterinnen.

## Prüfung und erster Prototyp

Die Anlage mit großer Kolonie dient als Vorschau. Die Gründung beginnt separat mit einer Königin. Die erste Brut lebt im Modell von ihren Reserven. Erst danach wird die Futterstelle aktiv. Die Echtzeit startet mit einer ausdrücklichen Gründung. Der Server verwaltet die gemeinsame Zeit unabhängig von der Bildrate. Bei einem Ausfall wird die Zeit beim nächsten Start nachgeholt. Der aktuelle Funktionsumfang und die offenen Punkte stehen in der [Projektübersicht](../README.md).
