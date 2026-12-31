# Dauerbetrieb und Wiederherstellung

## Was automatisch geschieht

Der Dienst `formica.service` auf `pi5` berechnet die Kolonie unabhängig vom Browser in Minutenschritten. Nach einem Ausfall holt er die fehlende Zeit nach. Er meldet sich jede Minute bei systemd. Bleibt diese Meldung drei Minuten aus, beendet systemd den hängenden Prozess. Nach einem Prozessausfall startet systemd den Dienst mit zehn Sekunden Verzögerung erneut. Ein bewusstes Stoppen bleibt wirksam. Der private Socket liegt in einem von systemd verwalteten Laufzeitverzeichnis, das systemd beim Stoppen entfernt.

Beim Speichern schreibt der Dienst eine temporäre Datei, synchronisiert sie, ersetzt den alten Stand atomar und synchronisiert das Verzeichnis. Eine SHA-256-Prüfsumme und Prüfungen der Modellwerte erkennen beschädigte oder unvollständige Dateien. Auf dem Pi ist ein gültiger Spielstand zum Spielen erforderlich. Eine fehlende oder beschädigte Datei sperrt die Pflege. Es erfolgt kein automatischer Rücksprung.

| Ort | Inhalt |
| --- | --- |
| Pi · `~/formica/data/kolonie.json` | Aktiver Stand mit der vollständigen Simulation |
| Pi · `~/formica/data/kolonie.json.observations.gz` | Messarchiv zum aktuellen Spielstand |
| Pi · `~/formica/data/backups/JJJJ-MM-TT.json.observations.gz` | Passendes Messarchiv ab Phase 2, sofern verfügbar |
| Pi und Mac · `data/vor-phase2-20261230-181642/wechsel.json` | Geprüfter Stand unmittelbar vor dem Versionswechsel |
| Pi · `~/formica/data/backups/JJJJ-MM-TT.json` | Bis zu sieben geprüfte Tagesstände |
| Mac · `data/backups/latest.json` | Jüngste Kopie aus dem Pi-Betrieb |
| Mac · `data/kolonie.json` | Historischer Stand vor dem Pi-Umzug |

Der Timer `formica-backup.timer` läuft täglich um 03:15 Uhr nach der Ortszeit des Pi. Bei einem verpassten Termin holt systemd den Lauf beim nächsten Start nach. Pro Datum bleibt die erste Sicherung erhalten. Erst nach Prüfung aller Tagesdateien entfallen ältere Stände. Bei einem Defekt bleibt die betroffene Datei erhalten und der Sicherungsdienst meldet einen Fehler im Journal.

Der Mac sichert beim ersten Abruf, nach Verbindungsfehlern oder mehr als einer Minute Pause, nach bestätigter Pflege und bei geöffneter Ansicht etwa alle 15 Minuten. Bei einer fehlerhaften Mac-Kopie erscheint ein Hinweis unter **Pflege**. Eine beschädigte Kopie separat archivieren, damit wieder ein neuer Stand gespeichert werden kann. Die Sicherung auf dem Mac hängt von der aktiven Verbindung ab.

## Verbindung und Pflege

**Pflege** zeigt den Zeitpunkt der letzten Serverbestätigung. Bei Verbindungsverlust bleiben die zuletzt bestätigten Werte sichtbar, Pflege und Gründung werden gesperrt. Der Browser fragt im Abstand von 15 Sekunden nach dem Zustand. Nach der Rückkehr lädt er auch das Tagebuch und gleicht offene Aktionskennungen mit den letzten 128 gespeicherten Bestätigungen ab. Keine Aktion wird selbsttätig erneut ausgelöst. Fehlt eine Bestätigung, verwendet ein erneuter Klick für dieselbe Maßnahme die bisherige Kennung. Offene Kennungen liegen im lokalen Browserspeicher.

## Prüfen

Im Projektordner auf dem Mac ausführen.

```sh
ssh pi5 'systemctl show formica -p ActiveState -p WatchdogTimestamp -p NRestarts'
ssh pi5 'systemctl list-timers formica-backup.timer --no-pager'
ssh pi5 'journalctl -u formica -u formica-backup -n 25 --no-pager'
ssh pi5 'cd ~/formica && for f in data/backups/*.json; do node backup.js verify "$f"; done'
node backup.js verify data/backups/latest.json
```

Die Prüfung zeigt die Simulationszeit in UTC und die Zahl der Arbeiterinnen. Bei einem Speicherfehler zuerst freien Platz und Zugriffsrechte kontrollieren. Falls die aktive Datei die Prüfung besteht, nach Behebung der Ursache den Dienst neu starten und den Zustand abrufen.

## Bewusst einen Stand wiederherstellen

Eine Wiederherstellung ersetzt den aktiven Stand. Alle seit der ausgewählten Sicherung ausgeführten Pflegeaktionen fehlen anschließend. Die Echtzeit bis zur Gegenwart wird nachberechnet. Das kann die Versorgung der Kolonie beeinflussen. Vorher alle Terrarium-Tabs schließen und die gewünschte Datei prüfen.

Für einen Tagesstand auf dem Pi das Datum im Beispiel durch das ausgewählte **vorhandene** Datum ersetzen.

```sh
ssh pi5 'cd ~/formica && datei=data/backups/2026-12-29.json &&
  node backup.js verify "$datei" &&
  sudo systemctl stop formica &&
  node backup.js restore "$datei" &&
  sudo systemctl start formica'
```

Für die Mac-Kopie zuerst im Projektordner eine eigene Datei auf dem Pi anlegen. Dann den ausgegebenen Dateinamen anstelle des Tagesstands im obigen Befehl einsetzen.

```sh
node backup.js verify data/backups/latest.json &&
  ssh pi5 'cd ~/formica && umask 077 && ziel=$(mktemp data/mac-XXXXXXXX) && cat > "$ziel" && node backup.js verify "$ziel"' < data/backups/latest.json
```

Das Wiederherstellungsprogramm prüft die gewählte Sicherung erneut, verweigert den Austausch bei laufendem Dienst und bewahrt die vorherige Datei als `data/kolonie.json.vor-restore-….bak` auf. Schlägt die Wiederherstellung nach dem Stoppen fehl, bleibt der Dienst angehalten. Die Ursache beheben und erst mit geprüftem Spielstand wieder starten. Anschließend den Dienststatus prüfen und die Ansicht über **Formica starten.command** öffnen.

## Umfang der Tests

Die automatisierten Tests arbeiten mit getrennten Dateien. Sie vergleichen 24 Stunden Nachberechnung mit einem minutengenauen Referenzlauf, simulieren verlorene Antworten und prüfen die Sperre bei Defekten. Die Überwachung wurde mit einem separaten Dienst und verkürzter Frist auf dem Pi getestet. Ein Ausfall des gesamten Geräts, etwa bei Netzteil- oder Laufwerksdefekt, benötigt weiterhin die Wiederherstellung des Pi oder einen Ersatzrechner.

## Messarchiv ab Phase 2

Der Phase-2-Server hält die Beobachtungen neben dem Spielstand in `kolonie.json.observations.gz`. Der reguläre Status enthält nur die Information, ob ein Archiv vorhanden ist. Die gesonderte Abfrage `GET /api/observations` liefert die Messreihe. Ein Neustart übernimmt sie nur, wenn Modellkennung, Zeit und Prüfsumme des zugehörigen Spielstands passen. Ein fehlendes, nicht lesbares oder abweichendes Archiv startet eine neue Reihe. Der Spielstand hat Vorrang. Nach einem Schreibfehler zeigt der Bericht an, dass die Beobachtungen nur im Speicher liegen.

Der tägliche Lauf von `backup.js daily` auf dem Pi versucht die passende Archivdatei neben dem geprüften Tagesstand abzulegen. `backup.js restore` übernimmt bei passender Datei auch die Beobachtungen. Die automatische Mac-Kopie unter `data/backups/latest.json` enthält weiterhin nur den Spielstand. Der JSON-Export im Bericht ist für die Auswertung bestimmt. Er ersetzt keine Sicherung.

Seit der [Umstellung am 30. Dezember 2026](Phase-2-Umstellung.md) läuft Phase 2 auf dem Pi. Bei weiteren Updates gehören die Servermodule und die gemeinsam genutzten Module in `web/` zum selben Versionsstand. Den Mac-Client nach einem Codewechsel neu starten, da er die statischen Dateien beim Start einliest. Keine lokalen Spielstände auf den Pi übertragen.
