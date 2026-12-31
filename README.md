# Formica · Ein Jahr unter der Erde

**Deutsch** · [English guide](README.en.md) · [English handbook (PDF)](output/pdf/Formica-Handbook.pdf) · [English trailer](https://github.com/MichaelHein65/Formica/raw/refs/heads/main/docs/Formica-en.mp4)

Eine Königin und zwanzig Arbeiterinnen ziehen in dein virtuelles Waldterrarium. Du stellst Wasser und Futter bereit. Die Ameisen entscheiden, wohin sie laufen, wo sie die Brut ablegen und wann sie das Nest erweitern. Ein Tag dauert 24 Stunden.

[![Formica – Was wird aus zwei Eiern? Zum Trailer](docs/bilder/trailer.jpg)](https://github.com/MichaelHein65/Formica/raw/refs/heads/main/docs/Formica.mp4)

**[Trailer ansehen · 44 Sekunden](https://github.com/MichaelHein65/Formica/raw/refs/heads/main/docs/Formica.mp4)** · **[Bebildertes Handbuch · 14 Seiten](output/pdf/Formica-Handbuch.pdf)** · **[Mit deiner KI ein eigenes System bauen](docs/System.md)**

**Sprache wechseln** · Wähle oben am Globus **Deutsch** oder **English**. Die Weboberfläche und die Apps für Mac und iPhone merken sich deine Wahl jeweils separat.

## In wenigen Minuten ins Nest

Für die Webversion reichen ein Computer mit Node.js ab Version 18, npm und ein Browser mit WebGL 2. Der Raspberry Pi ist optional. Du kannst den [Projektordner als ZIP laden](https://github.com/MichaelHein65/Formica/archive/refs/heads/main.zip) und im entpackten Ordner mit `npm ci` beginnen oder Git verwenden.

```sh
git clone https://github.com/MichaelHein65/Formica.git
cd Formica
npm ci
npm run demo
```

Öffne **[die Testkolonie](http://127.0.0.1:48974)**. Sie hat zwei Tage Vorgeschichte, Brut und einen Zuckertropfen am Moos. Unter **Bericht** siehst du die ersten Messwerte. Beende die Demo im Terminal mit Strg+C. Sie verwirft ihre Daten.

Für eine **eigene Kolonie** starte im frischen Klon `npm start`, öffne **[das Terrarium](http://127.0.0.1:4173)** und wähle **Kolonie gründen**. Im lokalen Betrieb liegen Spielstand und Messarchiv in `data/`. Auch bei ausgeschaltetem Rechner vergeht Zeit. Beim nächsten Start rechnet Formica die fehlenden Minuten nach. Es gibt keine automatische Pflege.

![Das Terrarium in der lokalen Demo mit Wald, Wiesenarena und Statusanzeige](docs/bilder/start.jpg)

## Was wird aus einem Ei?

Wähle im Bericht **Vom Ei zur Sammlerin** und merke dir ein Gelege. Die Kamera zeigt dir, wo es liegt. Wechselt eine Arbeiterin den Brutplatz, verrät der Bericht, welche Kammer sie gewählt hat. Nach dem Schlupf kannst du der Arbeiterin folgen.

| Eier | Larven | Puppen |
| --- | --- | --- |
| ![Eier im Nest](docs/bilder/eier.jpg) | ![Arbeiterinnen bei den Larven](docs/bilder/larve.jpg) | ![Kokons in der Puppenkammer](docs/bilder/puppen.jpg) |

- **Pflege** zeigt, was knapp wird. Vergleiche Schale und Vorrat im Nest. Die Sammlerinnen tragen Zucker und Eiweiß ein.
- **Kammerklima** zeigt, wie sich Wasser nach einer Befeuchtung verteilt. Im Bericht kannst du zwei Räume vergleichen.
- **Große Kolonie** zeigt eine getrennte Vorschau mit 80 Arbeiterinnen. Wähle **Ausbau mit 250 ansehen**, um auch die Heidearena zu erkunden.

![Ausbauvorschau mit Waldterrarium, Wiese und Heide](docs/bilder/gesamt.jpg)

## Zwei mögliche Jahresverläufe

Für das Modelljahr 2027 haben wir zwei Kolonien in Minutenschritten vorausgerechnet. Die erste beginnt mit einer Kopie vom 31. Dezember 2026, zwei Eiern und einmalig verschobener Winterruhe. Die zweite beginnt am selben Tag mit einer normalen Wintergründung ohne Brut. Die Zahlen sind **Simulationsergebnisse**. Sie sind weder eine Wachstumszusage noch eine Anleitung für die Haltung lebender Ameisen.

| Arbeiterinnen | Start | März | Juni | September | Dezember |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Warmer Start](docs/Aufbau.csv) | 20 | 99 | 382 | 584 | 475 |
| [Winterstart](docs/Winterstart.csv) | 20 | 20 | 16 | 219 | 193 |

Ende September hat die erste Kolonie noch 95 Larven, aber keine Eier und Puppen mehr. Bis Jahresende bleiben diese Larven in Ruhe. Derweil nimmt die Zahl der Arbeiterinnen ab. Die beiden Läufe haben unterschiedliche Ausgangsstände und Zufallsverläufe. Ab Mai überschreitet der warme Lauf die bisher mit 250 Arbeiterinnen getestete Leistung der 3D-Ansicht.

| Januar im warmen Nest | August bei der Königin | Dezember in Winterruhe |
| --- | --- | --- |
| ![Erste untere Kammer](docs/bilder/brut.jpg) | ![Viele Arbeiterinnen um die Königin](docs/bilder/august.jpg) | ![Königin und Arbeiterinnen in der Ruhe](docs/bilder/dezember.jpg) |

[Alle Monate und Rechenweg](docs/Jahr.md) · [Das Zeitmodell und seine Quellen](Konzept/Zeitmodell.md) · [Verhalten der Tiere](Konzept/Verhalten.md)

## Bau mit deiner KI dein eigenes System

Vielleicht willst du nur auf dem Laptop spielen. Vielleicht soll ein Tablet in der Küche zeigen, was sich über Nacht verändert hat. Gib deinem KI-Codeassistenten eine Arbeitskopie des Repos und beschreibe, welche Geräte du schon hast. Für den Betrieb der Simulation brauchst du keinen KI-Zugang.

> Lies README.md und docs/System.md. Hilf mir, Formica auf meinem Gerät einzurichten. Frag zuerst, wann und wo ich die Kolonie sehen möchte. Starte mit der Demo. Baue mir eine Ansicht für die Veränderungen seit gestern und prüfe sie mit einer Testkolonie. Lass meinen echten Spielstand unangetastet.

[Lokaler Betrieb, Mini-PC, NAS und private Server](docs/System.md) · [Bedienung und ursprünglicher Pi-Aufbau](docs/Bedienung.md) · [Weitere Beobachtungsideen](Konzept/Beobachtungen.md)

## Für Entwicklerinnen und Entwickler

| Bereich | Einstieg |
| --- | --- |
| Echtzeit und Entwicklung | [simulation.js](simulation.js), [biology.js](biology.js), [seasons.js](seasons.js) |
| Entscheidungen, Klima und Nahrung | [behaviour.js](behaviour.js), [climate.js](climate.js), [nutrition.js](nutrition.js) |
| Messungen und Bericht | [observations.js](observations.js), [web/report.js](web/report.js) |
| 3D-Ansicht im Browser | [web/scene.js](web/scene.js), [web/habitat.js](web/habitat.js) |
| Speicher und Server | [storage.js](storage.js), [server.js](server.js), [deploy](deploy) |
| Optionale Apple-Clients | [Apple](Apple), [eigene Konfiguration](docs/System.md#apple-clients) |

`npm test` prüft das Modell und die Speicherung. `npm run test:ui`, `npm run test:report` und `npm run test:language` verwenden installiertes Chrome und eigene temporäre Spielstände. `node scripts/handbuch.mjs` erzeugt die HTML- und PDF-Ausgaben aus Bildern und CSV-Dateien.

Ein frischer Klon startet lokal. Eine vorhandene Datei `data/pi-host` schaltet den Webserver auf einen SSH-Client um. Mit `FORMICA_SAVE` und einem eigenen Port kannst du Tests trennen. Lass den lokalen Dienst auf der Loopback-Adresse. Zugangsdaten, Datensicherungen und Geräteparameter gehören nicht ins öffentliche Repository.

## Lizenz und Material

Der eigene Quellcode steht unter der [MIT-Lizenz](LICENSE). Abhängigkeiten behalten ihre jeweiligen Lizenzen, insbesondere [Three.js im Apple-Paket](Apple/Scene/THREE-LICENSE.txt). Die MIT-Freigabe für den Code umfasst keine eigenständige Lizenz für Bilder, Video oder Musik. Die 3D-Aufnahmen stammen aus Formica. [Konzeptbilder und Texturen](Konzept/Bildprompts.md) wurden mit Imagegen erstellt. Der Trailer nutzt eine eigens mit Sound erzeugte Instrumentalspur.
