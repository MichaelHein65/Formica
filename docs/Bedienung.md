# Bedienung und Referenzaufbau

[Read in English](User-guide.md)

> Dieser Bericht beschreibt die ursprüngliche Installation. Ein frischer Klon startet lokal. Für den Einstieg siehe [Schnellstart](../README.md). Persönliche Sicherungen und Geräteparameter bleiben auf dem jeweiligen Rechner.

Echtzeitsimulation einer Kolonie der Schwarzen Wegameise (*Lasius niger*). Die aktive Kolonie läuft auf dem Raspberry Pi 5. [Nächste Optimierungen und Abnahmekriterien](../Konzept/Optimierungsplan.md)

[Was hat sich seit gestern verändert? 14 Ideen für das Beobachten und Erforschen der Kolonie](../Konzept/Beobachtungen.md)

## Sprache wechseln

Wähle oben am Globus **Deutsch** oder **English**. In der Mac- und iPhone-App zeigt das Kürzel **DE** oder **EN** die aktuelle Sprache. Beim ersten Start ist Deutsch eingestellt.

Der Browser speichert die Auswahl pro Profil und Webadresse, die Apps jeweils auf dem Gerät. Du kannst dieselbe Kolonie gleichzeitig in beiden Sprachen betrachten. Beim Wechsel bleiben die Kamera, der Bericht und die vorgemerkte Brut erhalten. Formica übersetzt auch die bekannten Tagebucheinträge bei der Anzeige. Spielstand und JSON-Export bleiben unverändert.

## Phase 2 im Dauerbetrieb

Seit 30. Dezember 2026 läuft Phase 2 auf dem Pi. Öffne am Mac **Formica** in deinem Programme-Ordner oder über **Formica starten.command**. Das iPhone benötigt eine aktive Tailscale-Verbindung zum Pi. Beide Apps teilen sich dieselbe Kolonie. [Installation, Testprotokoll und Rückweg](../Konzept/Apple-Apps.md)

[Umstellung und Sicherungen](../Konzept/Phase-2-Umstellung.md) · [Liveaufnahme kurz nach der Umstellung](../Konzept/Phase-2-Live.jpg)

### Getrennte Testkolonie

Doppelklick auf **[Formica Phase 2 ansehen.command](../Formica%20Phase%202%20ansehen.command)** startet eine **Testkolonie** auf [Port 48974](http://127.0.0.1:48974). Alternativ im Projektordner `npm run demo` ausführen. Die Testkolonie enthält zwei simulierte Tage Vorgeschichte mit einem vorgegebenen Ei, einem angebotenen Zuckertropfen und einer Nestbefeuchtung. Danach läuft die Zeit 1:1 weiter. Die Daten liegen im temporären Verzeichnis und werden beim Beenden mit Ctrl+C verworfen. Die aktive Kolonie auf dem Pi bleibt getrennt.

### Erweiterte Beobachtungen im bisherigen Webclient

- **Bericht** zeigt die Veränderungen seit dem letzten sichtbaren Seitenaufruf in diesem Browserprofil. Beim ersten Mal siehst du bis zu zwölf Stunden. Über „Bericht aktualisieren“ holst du einen neuen Stand. Die regelmäßigen Statusabfragen setzen die Besuchsmarke nicht zurück.
- **Kammerverlauf** zeigt zwei frei wählbare Räume. Wähle eine Befeuchtung und ziehe den Zeitregler. Die Linien stehen für Feuchtepunkte im Modell. Die Messzeile zeigt Temperatur und Belegung am gewählten Zeitpunkt. Ein Klick öffnet den Raum in der Gegenwart. Klappe einen Transport auf, um die Entscheidung und das Absetzen nachzulesen. „Messdaten als JSON“ exportiert die Beobachtungen einschließlich Zeitgrenzen und Einheiten.
- **Vom Ei zur Sammlerin** verbindet die Eiablage mit allen Entwicklungsstadien. Wähle ein Gelege im Bericht aus oder tippe in der Brutkammer auf ein Bruttier. Der Stern merkt sich die Auswahl in diesem Browser. Sobald eine Arbeiterin daraus geschlüpft ist, kannst du ihr folgen.
- **Pflege → Zuckertropfen am Moos** bietet eine zusätzliche Zuckerquelle an. Im Bericht siehst du unter „Futterwege“, welche Sammlerinnen die Quelle wechselten. „Jahresvergleich“ zeigt die Kalenderphase und die tatsächliche Ruhe sowie Wasserverbrauch, Reserven und belegte Räume.
- **Große Kolonie → Ausbau mit 250 ansehen → Aushub am Nesteingang** zeigt den fertigen Erdfächer. Den echten Fortschritt einer Kolonie zeigt „Becken“.

[Arbeitsprotokoll, Modellgrenzen und Prüfungen](../Konzept/Phase-2-Loops.md) · [Testaufnahme des Berichts](../output/phase2/bericht.jpg)

## Bisheriger Webclient als Reserve

Doppelklick auf **Formica Browser.command** öffnet [Formica](http://127.0.0.1:4173) im Browser. Nach einem Neustart des Mac erneut doppelklicken. Der Mac liefert die 3D-Ansicht und fragt den Pi über die vorhandene SSH-Verbindung zu `pi5` ab. Dazu müssen der Pi und der SSH-Zugang erreichbar sein. Bei einer Unterbrechung zeigt die Oberfläche „Offline“ und versucht es regelmäßig erneut. Vor einer erneuten Pflegeaktion den Zustand und das Tagebuch prüfen.

- **Übersicht** zeigt beide über zwei Rampen und eine transparente Röhre verbundenen Becken. Die eigene Kolonie startet mit einer Königin und 20 Arbeiterinnen. **Große Kolonie** zeigt eine getrennte Vorschau mit 80 Arbeiterinnen und Brut. Über **Ausbau mit 250 ansehen** erscheinen die dritte Arena und zwei neue Kammern.
- **Becken** öffnet die lokalen Feuchtewerte. Dort kannst du nach der Gründung die Heidearena an die Wiesenarena ankoppeln und den neuen Übergang beobachten. Zum Entfernen bei reservierten Wegen zuerst **Arena räumen** wählen, die Rückkehr abwarten und dann **Heidearena abkoppeln** wählen. [Becken, Wachstum und Leistung](../Konzept/Ausbau.md)
- **Kammerklima** zeigt Temperatur, Feuchte und Brutbelegung pro Raum. Ein Klick öffnet die Kammer im 3D-Nest. Unter **Pflege** befeuchtest du die Nestzone. Das Wasser verteilt sich mit Verzögerung. [Wie die Arbeiterinnen einen Brutplatz wählen](../Konzept/Verhalten.md#kammerklima)
- **Brutkammer** öffnet die Kameratasten für Eier, Larven und Puppen. Frisch gelegte Eier liegen kurz bei der Königin. Die Arbeiterinnen bringen sie in eine geeignete Brutkammer und wechseln bei Bedarf den Ablageort. Die Kamera folgt der Brut und zeigt bei einem gemeinsamen Ablageort den Kammernamen an. **Brutpflege** folgt einer Arbeiterin während der Pflege oder eines Transports. Die Taste wird aktiv, sobald etwas zu beobachten ist. Unter **Große Kolonie → Brutkammer** kannst du alle drei Stadien jederzeit in der Vorschau ansehen. [Beispiel einer Larvenfütterung](../Konzept/Brutpflege.jpg)
- **Erkundung** und **Sammlerin folgen** wählen eine Arbeiterin zum Beobachten. Unter **Aktivität** kannst du ein bestimmtes Tier auswählen. **Duftspuren** zeigt markierte Wege. [Verhalten und Grenzen des Modells](../Konzept/Verhalten.md)
- **Königin**, **Rampen**, **Futter** und die weiteren Kameraziele führen in die gemeinsame 3D-Szene. Mausrad oder zwei Finger bewegen die Kamera, Ziehen verschiebt sie. Ziehen mit der rechten Maustaste, Umschalttaste oder aktivem Drehsymbol dreht die Kamera. Doppelklick fokussiert eine Stelle, die Zoomanzeige setzt die Ansicht zurück.
- **Pflege** zeigt priorisierte Hinweise, Verbrauch und Reichweiten. Klicke einen Ortsnamen an, um die Stelle im Terrarium zu sehen. [So entstehen die Schätzungen](../Konzept/Pflege.md).
- **Futterverteilung** zeigt Lieferungen ins Nest, Fütterungen der Königin und die Eiweißversorgung. Zuckervorrat und Sättigung sind getrennte Größen. [So wird die Nahrung verteilt](../Konzept/Zeitmodell.md#wie-die-kolonie-nahrung-verteilt).
- **Zeit und Entwicklung** im Koloniepanel schätzt die mittlere Entwicklungsdauer bei der angezeigten Temperatur.
- **Kolonie gründen** beginnt die Echtzeit. Ein Tag dauert 24 Stunden. Auch die Zeit bei ausgeschaltetem Rechner zählt. Schaue regelmäßig unter **Pflege** nach. Kein automatischer Ausgleich bei Versorgungsmangel.
- Unter **Tagebuch** erscheinen die letzten 120 Ereignisse. Eine neue Gründung ist nach dem Erlöschen möglich. Sie ersetzt nach Bestätigung das alte Tagebuch.

## Betrieb auf dem Raspberry Pi 5

[Anleitung für Sicherung, Prüfung und Wiederherstellung](../Konzept/Dauerbetrieb.md). Täglich um 03:15 Uhr sichert der Pi den Spielstand und behält sieben Tagesstände. Die Mac-App speichert bei Verbindung automatisch eine geprüfte Kopie unter `~/Library/Application Support/Formica/latest.json`. Die Reserve im Webclient verwendet weiterhin `data/backups/latest.json`.

Auf `dem Referenzgerät` läuft `formica.service` unter dem Benutzer `pi` in `/home/pi/formica`. Der Dienst startet beim Hochfahren. Er aktualisiert `/home/pi/formica/data/kolonie.json` in Minutenschritten und nach der Pflege. Nach einer Unterbrechung holt er fehlende Minuten nach. Auch wenn der Mac ausgeschaltet ist, verbraucht die Kolonie Vorräte.

Auf dem Pi lauscht der Dienst nur am privaten Unix-Socket `/run/formica/server.sock`. Die Mac-Anwendung lädt Texturen und Modelle lokal und führt für die zulässigen Spielaktionen per SSH einen curl-Aufruf auf dem Pi aus. Sie benötigt keine Portweiterleitung. Der lokale Webzugang ist auf den Mac beschränkt. Für das iPhone vermittelt ein separater Dienst die Anfragen über den privaten Tailscale-Zugang und prüft das Besitzerkonto.

Diese Befehle auf dem Mac prüfen Dienst und Spielstand.

```sh
ssh pi5 'systemctl is-enabled formica && systemctl is-active formica'
ssh pi5 'curl -fsS --unix-socket /run/formica/server.sock http://localhost/api/state'
```

Die Datei `data/pi-host` auf dem Mac enthält den SSH-Namen und aktiviert den Clientbetrieb auch bei `npm start`. Sie liegt im ignorierten Datenordner und muss bei einem Umzug auf einen neuen Mac zusammen mit dem SSH-Zugang eingerichtet werden. Ohne diese Datei startet Formica eine lokale Simulation. Die lokale `data/kolonie.json` ist seit dem Umzug eingefroren. Sie darf den laufenden Pi-Spielstand bei einem Update nicht überschreiben.

Die Sicherung vor der Übernahme liegt auf dem Mac unter `data/kolonie.json.vor-pi-20261229-181553.bak` und auf dem Pi unter `/home/pi/formica/data/kolonie.json.vor-pi.bak`. Für eine weitere manuelle Sicherung auf dem Mac im Projektordner ausführen.

```sh
scp pi5:/home/pi/formica/data/kolonie.json "data/kolonie-$(date +%Y%m%d-%H%M%S).bak"
```

Für Tests mit eigenem Spielstand `FORMICA_SAVE` auf eine separate Datei setzen und einen anderen Port wählen. Diese Einstellung deaktiviert den Pi-Zugriff für den Testprozess.

## Stand des Modells

[Das Zeitmodell](../Konzept/Zeitmodell.md) erläutert Laufzeiten, Eiablage, Brutentwicklung und Lebensdauer. Die 3D-Szene erfordert WebGL 2. Die [Oberflächentexturen](../web/materials) wurden mit dem integrierten Imagegen-Werkzeug erzeugt. [Bildprompts](../Konzept/Bildprompts.md)

Der Server speichert die Kolonie unabhängig von der Kamera. Bei alten Spielständen sichert er vor der Umstellung die bisherige Datei im Ordner data. Eine aktive, allein gegründete Kolonie erhält einmalig 20 Arbeiterinnen und bei leerer Schale eine Startportion Futter. Danach liegt die Pflege beim Halter.

Arbeiterinnen wählen ihre Aufgaben und Wege innerhalb eines Geländenetzes. Der Platz für sichtbare Arbeiterinnen wächst mit der Kolonie. Geprüft sind bis zu 250 Arbeiterinnen. Bei Platzbedarf können sie am Fenster zwei vorgezeichnete Gänge und Kammern erschließen. Die Heidearena hat einen festen Anschluss. Der Jahreslauf berücksichtigt die Winterruhe. Freier Tunnelbau und beliebig kombinierbare Becken sind noch offen.

## Tests

`npm test` prüft Modell, Sicherungen und Serververhalten. `npm run test:ui` braucht die Entwicklungsabhängigkeiten und installiertes Chrome. Der Browsertest verwendet eine temporäre Datei und einen eigenen Server auf Port 48973. `npm run test:report` prüft die Phase-2-Oberfläche mit einer getrennten Testkolonie auf Port 48975.
