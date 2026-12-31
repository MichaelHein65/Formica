# Dein eigenes Formica

[Read in English](Setup.md)

Du möchtest beim Frühstück sehen, ob über Nacht eine Arbeiterin geschlüpft ist? Dafür genügt der Bericht im Browser. Für ein Display in der Küche brauchst du zusätzlich eine Anzeige, die den letzten bestätigten Stand kennt. Erst wenn mehrere Geräte unabhängig voneinander zugreifen sollen, lohnt sich ein gemeinsamer Dienst.

| Einsatz | So fängst du an | Was du einplanen solltest |
| --- | --- | --- |
| Einmal ausprobieren | `npm run demo` und [Demo öffnen](http://127.0.0.1:48974) | Beim Beenden verschwindet die Testkolonie. |
| Ein Rechner, eigene Kolonie | `npm start` und [Terrarium öffnen](http://127.0.0.1:4173) | Speichere den Ordner `data/` regelmäßig. Beim nächsten Start holt Formica verstrichene Minuten nach. |
| Zweites Fenster auf demselben Rechner | Eigene Ansicht im Webclient oder lokales Dashboard | Lies den Status vom selben Prozess. Eine zweite Simulation würde einen zweiten Zeitverlauf erzeugen. |
| Bereits vorhandener Linux-Rechner, Mini-PC oder NAS mit Node.js | Den Dienst und die Pfade in `deploy/` an das System anpassen | Prüfe Schreibrechte, Start nach Neustart und Backups. Für ein NAS gibt es kein fertiges Installationspaket. |
| Mehrere Geräte mit einer Kolonie | Privater Server und getrennte Clients, wie beim [Pi-Aufbau](../Konzept/Dauerbetrieb.md) | SSH für den Mac, ein privater Tailscale-Zugang für iOS. Der Server bleibt der einzige Schreiber. |

Der normale lokale Server hat keine Benutzeranmeldung. Lass ihn auf der voreingestellten Loopback-Adresse. Veröffentliche den Code, behalte deine laufende Kolonie und die Konfiguration privat.

## Drei Aufgaben für deine KI

Kopiere den Starttext und eine Aufgabe in deinen KI-Codeassistenten. Arbeite in einem eigenen Klon oder Fork. Der Assistent braucht Zugriff auf die Projektdateien. Im laufenden Spiel ist kein KI-Dienst erforderlich.

> Lies README.md und docs/System.md. Frag mich nach meinem Betriebssystem, meinen Geräten und wann ich die Kolonie sehen möchte. Erkläre mir zuerst den einfachsten Aufbau, der dazu passt. Bewahre die Echtzeit und benutze für Änderungen eine Testkolonie. Greife weder auf private Daten noch auf meinen laufenden Server zu. Dokumentiere Start, Test und Rückweg. Führe die passenden Tests aus.

### 1 · Ein Morgenbericht für den Laptop

> Erweitere den Webclient um eine schmale Ansicht „Seit gestern“. Zeige geschlüpfte Arbeiterinnen, die Wasserentnahme und die zuletzt belegte Brutkammer. Verwende nur vorhandene Messwerte. Unterscheide fehlende Daten von null Ereignissen und kennzeichne den letzten Abruf. Teste eine Lücke, eine Nachfüllung und den ersten Besuch.

**Prüfen** · Die Summe des Wasserverbrauchs darf beim Auffüllen nicht negativ werden. Beim ersten Start ist das tatsächlich erfasste Zeitfenster sichtbar. Einstieg über [web/report.js](../web/report.js), [web/analysis.js](../web/analysis.js) und [observations.js](../observations.js).

### 2 · Ein altes Tablet als Anzeige

> Baue eine nur lesende Ansicht mit Uhrzeit, Arbeiterinnen, Brut nach Stadien und dem nächsten Pflegehinweis. Zeige bei einem Ausfall den letzten Stand mit einem deutlichen Offline-Hinweis. Plane einen privaten, authentifizierten Zugriff, bevor du das Tablet verbindest. Öffne keinen öffentlichen Port. Entwickle zuerst am Rechner mit den Demo-Daten.

**Prüfen** · Alle Inhalte müssen ohne Pflege- oder Gründungsbefehle funktionieren. Zeige bei fehlendem Kontakt keinen aktuellen Messwert vor. Ein Browser auf dem Tablet erreicht über 127.0.0.1 nur das Tablet selbst.

### 3 · Den Jahresverlauf untersuchen

> Vergleiche die CSV-Dateien aus docs/ mit einem eigenen Durchlauf von scripts/jahr.mjs. Ändere in einer Kopie nur den Abstand zwischen zwei Pflegeprüfungen. Beschreibe, wann sich Brut, Vorräte und Gesundheit zum ersten Mal unterscheiden. Halte den Startzeitpunkt für beide Durchläufe gleich.

**Prüfen** · Vergleiche nur Läufe mit identischem Ausgangsstand als kontrollierten Versuch. Die beiden veröffentlichten Beispiele beginnen mit verschiedenen Kolonien. Die Werte im Bericht sind gerundet.

## Wo die Daten liegen

Die Demo läuft nach `npm ci` und `npm run demo`. In einem zweiten Terminal genügt dieser Lesetest mit Node.js.

```sh
node -e "fetch('http://127.0.0.1:48974/api/state').then(r=>r.json()).then(s=>console.log(s.workers, s.stages, s.season.label))"
```

- `GET /api/state` liefert unter anderem `time` in Unix-Millisekunden, `workers`, `stages` in der Reihenfolge Eier, Larven, Puppen und `season.resting`. Prüfe zuerst `started`. Vor der Gründung sind die Zahlen eine Vorschau.
- `GET /api/observations` enthält `archive` und `archiveSaved`. Ein fehlendes Archiv ist möglich. Im Archiv erläutert `units` die Einheiten. Die reguläre Serverzeit läuft auch bei einem Lesezugriff weiter.
- Die Weboberfläche und die mitgelieferten Clients übernehmen Pflegebefehle. Für reine Auswertungen genügen die beiden Lesewege oder der JSON-Export aus dem Bericht.

## Einen bestehenden Rechner nutzen

1. Starte zum Ausprobieren die lokale Variante im frischen Klon. Ohne `data/pi-host` und ohne eigene Umgebungsvariablen läuft sie lokal. Gründe eine Kolonie und beende den Prozess vor einer Übertragung.
2. Sichere `data/kolonie.json` und das zugehörige `data/kolonie.json.observations.gz` gemeinsam. Ein Export aus dem Bericht enthält keine vollständige Kolonie. Übernimm Dateien nur in ein leeres Ziel. Ersetze nie einen laufenden Spielstand.
3. Übertrage das Projekt und die Kopie auf den gewünschten Rechner. Passe Benutzer, Verzeichnisse und Node-Pfad in den Dienstvorlagen an. Der mitgelieferte systemd-Dienst setzt einen gültigen Spielstand voraus und bedient einen Unix-Socket. Ein Browser kann diesen Socket nicht direkt öffnen.
4. Prüfe den neuen Stand lokal auf diesem Rechner mit `curl --unix-socket /run/formica/server.sock http://localhost/api/state`. Vergleiche Gründungszeit und Arbeiterinnen. Richte auf dem Client erst danach einen SSH-Alias und die Datei `data/pi-host` mit diesem Alias ein. Der native Mac-Client verwendet den Alias `pi5`.
5. Teste Neustart und Wiederherstellung an einer entbehrlichen Kopie. Bei Problemen stoppe den neuen Prozess und kehre zu genau einer gesicherten Instanz zurück. [Betriebsprotokoll und Sicherungen](../Konzept/Dauerbetrieb.md)

## Apple-Clients

Die Apps sind Beispiele für eine private Serverinstallation. Der [Browser](../README.md) funktioniert unabhängig davon. Die Mac-App benötigt macOS 14 und den SSH-Alias. `Apple/build-mac.command` erstellt sie unter `output/apps/mac/Formica.app`. Der Starter im Hauptordner erwartet eine bereits installierte App in `~/Applications`.

Für iOS 17 oder neuer das Xcode-Projekt öffnen. Trage für deine eigene Installation folgende Werte in der ignorierten Datei `Apple/Local.xcconfig` ein. Die Adresse enthält Host und Port ohne Protokoll und Pfad.

```text
PRODUCT_BUNDLE_IDENTIFIER = org.example.meinformica
DEVELOPMENT_TEAM = DEIN_TEAM
FORMICA_SERVER = dein-privater-host.example:12443
```

Setze auf dem Server den Besitzer in `/etc/formica-app.env` als `FORMICA_OWNER`. Das Gateway setzt die Identitätsprüfung durch Tailscale Serve voraus. Der iOS-Client benötigt ein erreichbares privates HTTPS-Ziel. Für die Installation direkt in Xcode das eigene Gerät auswählen. Das optionale Skript `Apple/install-iphone.command` liest die Geräte-ID aus `FORMICA_DEVICE` oder `Apple/Device.local`. [Aufbau und bisherige Tests](../Konzept/Apple-Apps.md)

Der 3D-Renderer liegt fertig in `Apple/Scene/`. Nach Änderungen an den 3D-Quellen mit `npm install --prefix output/apps/tools --no-audit --no-fund esbuild@0.25.12` das Werkzeug installieren und `node Apple/prepare.mjs` ausführen.
