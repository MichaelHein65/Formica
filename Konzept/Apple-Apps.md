# Formica auf Mac und iPhone

## Loop 1 · Privater Zugriff

Der Pi bleibt der einzige Spielserver. Der bisherige Mac-Starter liegt in `output/apps/Starter.zip`. Die neue Mac-App nutzt den bestehenden SSH-Zugang `pi5`. Für das iPhone läuft auf dem Pi zusätzlich `formica-app.service` mit einem eigenen Unix-Socket. Tailscale Serve leitet nur den privaten HTTPS-Port 12443 dorthin. Der Dienst prüft den in `/etc/formica-app.env` hinterlegten Besitzer, den App-Header und bei Pflege die Auftrags-ID. Grundlage sind die [Identitätsheader von Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve#identity-headers). Geräte mit demselben Tailscale-Konto haben dieselben Rechte.

Freigegeben sind Status, Beobachtungen und die zehn Pflegeaktionen. Reset und Spielstandexport sind mobil gesperrt. Der Mac muss für das iPhone nicht laufen. Auf Reisen brauchen Pi und iPhone eine Internetverbindung und das iPhone muss im selben Tailscale-Konto verbunden sein.

Getestet mit `node --test test/app-gateway.test.js` auf Mac und Pi, einschließlich abgewiesener Fremdidentität, Browserherkunft, fehlendem Header, isoliertem Schreibtest und Schutz des Snapshots. Vom Mac lieferten Status und Bericht über HTTPS Daten, ohne App-Header kam HTTP 403. Die bestehende Simulation und die anderen Serve-Ports blieben unverändert.

Zum Abschalten ausschließlich dieses Zugangs auf dem Pi zuerst `sudo tailscale serve --https=12443 off`, dann `sudo systemctl disable --now formica-app.service` verwenden. Der Spielserver läuft dabei weiter.

## Loop 2 · Mac-Fenster und gemeinsame Spiellogik

SwiftUI zeigt die Kolonie und die Pflege in einem eigenen Fenster. Die lokale WebKit-Ansicht zeichnet nur die vorhandene Three.js-Szene aus dem App-Paket. Sie erhält Statusdaten und Kamerabefehle, lädt keine Website und kann keine Pflege auslösen. SSH liest alle 15 Sekunden im Vordergrund. Bei jedem Start, nach Pflege und spätestens nach 15 Minuten im aktiven Betrieb prüft der Mac die SHA-256-Summe der Pi-Kopie und schreibt atomar nach `~/Library/Application Support/Formica/latest.json`. Bei einem Verbindungsfehler bleibt der letzte Status mit Zeitstempel sichtbar. Die App sperrt Pflege und wiederholt keinen Auftrag automatisch.

Getestet auf dem Mac mit lokal gebauter und signierter App. Der Fensterabzug zeigt die Königin, Tag 2, 20 Arbeiterinnen, zwei Eier, 100 % Gesundheit und Kammerwerte. Die erste lokale Sicherung wurde geschrieben. Alle 73 Node-Tests liefen erfolgreich, einschließlich der Pflege an isolierten Spielständen. Am Pi wurde keine Pflege ausgelöst. Die mobile Pflegeansicht im iOS-Simulator hat dieselben echten Messwerte und die unterschiedlichen Freigaben für Tränke und Futter dargestellt. Die 3D-Ansicht war beim ersten mobilen Kaltstart nach sieben Sekunden noch schwarz und wird separat geprüft.

## Loop 3 · Grafikvergleich und Korrektur

Beim ersten Test fehlten die Strukturen des Bodens. Der Vergleich mit \`output/phase2/bericht.jpg\` und dem ersten iPhone-Bild zeigte glatte schwarze Flächen. Der neue Build bettet die drei Original-PNGs für Rinde, Erde und Moos verlustfrei als Daten-URLs im lokalen 3D-Paket ein. Der Ladehinweis verschwindet nach allen drei Texturmeldungen und einem gerenderten Bild. Die Schattenkarte hat wieder 2048 × 2048 Pixel. Die zusätzliche Begrenzung auf 30 Bilder/s entfällt. Kantenglättung, höhere interne Auflösung und feinere Arbeiterinnen in mittlerer Entfernung sind aktiviert. Keine Änderung der Spielregeln.

Geprüft im Mac-Fenster nach Neuaufbau des Pakets. In der freien Kamera sind Wurzeln, Kammerwände und der Boden wieder strukturiert. Vergleichsaufnahme in \`output/apps/terrain.png\`. Der Spielstand in der Mac-Sicherung wurde auch durch \`storage.js/decode\` validiert, mit unverändertem Gründungszeitpunkt.

## Loop 4 · iPhone und Bericht

Die iPhone-App hat eigene Tabs für Nest, Pflege, Bericht und Chronik. Das Terrarium lässt sich vergrößern. Die Kameraziele unter dem Bild lassen sich horizontal verschieben. Mit zwei Fingern zoomen, zum Verschieben ziehen und für die Drehung das Rotationssymbol verwenden. Antippen einer Arbeiterin oder eines Geleges öffnet die passende Nahaufnahme. Auf dem Mac blendet der Doppelpfeil die Seitenleiste aus.

Pflege erfordert eine Bestätigung. Der Pi prüft die Aktion erneut. Bei einer fehlenden Antwort bleibt die Auftrags-ID gespeichert. Der nächste Abruf prüft den Beleg. Die Besuchszeit für den Morgenbericht und die vorgemerkte Brut sind je Gerät getrennt. Der Bericht zeigt den Kammerverlauf der letzten 24 Stunden, Lebensläufe, Versorgung, Winterruhe und Ereignisse. Das Archiv lässt sich als JSON teilen. Die ausführliche Sechs-Stunden-Auswertung, der Jahresvergleich und das Vorschauvolk bleiben im bisherigen Webclient.

Geprüft mit iOS 26.1 im iPhone-17-Pro-Simulator gegen die echte private Pi-Adresse. Die Messwerte stimmen mit dem Mac überein. Nach der Grafikreparatur zeigt die Königinnenkammer Erde und Arbeiterinnen. Die erste Diagrammversion zeigte bei absoluten Millisekunden nur einen Punkt. Nach dem Wechsel auf Minuten ab Messbeginn erschienen beide Kurven. Die Detailansicht des Berichts wurde erneut fotografiert.

[3D vorher](../output/apps/phone-before.png) · [3D nachher](../output/apps/m0.png) · [Pflege](../output/apps/m1.png) · [Bericht](../output/apps/m2.png) · [Mac mit Königin](../output/apps/mac.png) · [Gesamtanlage](../output/apps/anlage.png)

## Loop 5 · Installation und Abnahme am 30.12.2026

- **Mac** · Version 2.1 liegt in `~/Applications/Formica.app`. Die App wurde lokal signiert, mittels `codesign --verify --strict` geprüft und über `Formica starten.command` geöffnet. Die App startet ohne Browser und lokalen Webserver. Der Test des installierten Fensters zeigt die korrigierte Nahaufnahme. Die Mac-Sicherung wurde erneut mit dem Spielstanddecoder gelesen.
- **iPhone 15 Pro** · Version 2.1 wurde für das gekoppelte Gerät signiert. Nach zwei fehlgeschlagenen WLAN-Verbindungen bestätigte Xcode die Installation. Die Bildschirmsperre verhinderte zunächst den Fernstart. Anschließend wurden der laufende Prozess auf dem Gerät und ein echter Abruf um 18:42:16 MEZ im App-Cache geprüft. Der Gründungszeitpunkt 1798551674961 stimmt mit der verifizierten Mac-Sicherung und dem Pi überein. 20 Arbeiterinnen, 2 Eier, 100 % Gesundheit. Der mobile Status enthält keine Spielstandkopie. Der Transport über das private HTTPS-Ziel wurde so auf dem Gerät geprüft. Ein reiner Mobilfunktest außerhalb des Heimnetzes und eine visuelle Abnahme am physischen Display stehen aus.
- **Pflege** · Die abschließende Suite mit `npm test` hat 74 von 74 Tests bestanden. Beim zusätzlichen Integrationstest liefen Spielserver und Gateway mit einer eigenen Kolonie in einem temporären Verzeichnis. Tränke von 70 auf 100 %, Wiederholung mit gleicher Kennung genau einmal im Archiv, fremde Aktion mit gleicher Kennung abgewiesen. Keine Testpflege an der echten Kolonie.
- **Pi** · `formica.service`, `formica-backup.timer` und `formica-app.service` waren aktiv. Die zusätzliche Schnittstelle ist für den Systemstart aktiviert. Das Spiel blieb am ursprünglichen Speicherort.

### Betrieb und Rückweg

Für unterwegs auf dem iPhone Tailscale verbinden, Formica öffnen und auf den grünen Live-Punkt achten. Beim nächsten Mobilfunktest WLAN am iPhone ausschalten, über Mobilfunk den Status aktualisieren und den Bericht öffnen. Nach etwa einer Minute erneut aktualisieren. Für diesen Test ist kein Eingriff in die Kolonie nötig. Bei Verbindungsverlust keine neue Pflege auslösen, bis der Pi wieder erreichbar ist und die Chronik geprüft wurde.

Die iPhone-App ist eine private Entwicklungsinstallation. Das eingebettete Profil gilt bis **29.12.2027**. Für eine Verlängerung mit gültiger Signierung auf dem Mac das entsperrte iPhone verbinden und `Apple/install-iphone.command` ausführen. Die App muss dazu nicht gelöscht werden. Alternativ `Apple/Formica.xcodeproj` in Xcode öffnen und das eigene iPhone als Ziel auswählen.

Der gebündelte Renderer ist im Projekt enthalten. Nach Änderungen an den 3D-Quellen einmalig `npm install --prefix output/apps/tools --no-audit --no-fund esbuild@0.25.12` und dann `node Apple/prepare.mjs` im Projektordner ausführen. Die Projektabhängigkeiten einschließlich Three.js müssen vorhanden sein. `Apple/build-mac.command` erzeugt die Mac-App lokal unter `output/apps/mac/Formica.app`. Das Buildskript ersetzt die installierte Version nicht automatisch.

Als Reserve öffnet `Formica Browser.command` die bisherige Ansicht auf demselben Pi. Für die vollständige Rückkehr zum alten Starter die native App beenden und verschieben, den vorherigen Starter aus `output/apps/Starter.zip` entpacken und den Inhalt von `Formica Browser.command` wieder als `Formica starten.command` verwenden. Der Pi-Spielstand bleibt dabei unangetastet.
