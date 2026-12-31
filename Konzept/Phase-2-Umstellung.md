# Formica · Phase 2 auf dem Raspberry Pi

**30. Dezember 2026, 18:18 Uhr MEZ** · Referenzgerät · Node.js 20.19.2 · Modell Formica 2.0

Die bestehende Kolonie läuft weiter. Zwischen dem Stopp des alten Dienstes und der ersten erfolgreichen Antwort der neuen Version lagen **650 Millisekunden**. Der Spielstand blieb beim Wechsel bytegenau erhalten. Der Pi hat keine Simulationsminute verloren.

![Beide Eier in der Puppenkammer und der Lebenslauf des ersten Eis](Phase-2-Live.jpg)

*Liveaufnahme vom Mac um 18:19 Uhr. Die Vormerkung gehörte zum isolierten Testprofil des Browsers. Beide Eier sind in der laufenden Kolonie vorhanden.*

## Loop 1 · Ausgangslage und Sicherung

Der Dienst lief mit aktivem Watchdog und automatischem Start. Um 18:16 Uhr wurde der vom Dienst bestätigte Stand geprüft und mit Programmcode sowie Dienstkonfiguration auf dem Pi gesichert. Eine zweite Sicherung erfolgte bei angehaltenem Dienst unmittelbar vor dem Austausch. Die Dateien liegen auf beiden Rechnern unter `data/vor-phase2-20261230-181642/` relativ zum jeweiligen Formica-Projekt. Auf dem Pi lautet der Projektpfad `/home/pi/formica`.

| Datei | Inhalt |
| --- | --- |
| `vorab.json` | Erste geprüfte Kopie aus dem Betrieb um 18:16:14 MEZ |
| `wechsel.json` | Letzter abgeschlossener Minutenschritt der alten Version um 18:18:14 MEZ |
| `programm.tar.gz` | Programmstand vor Phase 2 inklusive Materialien und Paketdefinitionen, ohne Daten und installierte Abhängigkeiten |
| `dienste.txt` | Tatsächlich geladene systemd-Konfiguration von Dienst, Sicherung und Timer |
| `vorab.sha256`, `wechsel.sha256` | Externe SHA-256-Prüfsummen, auf Pi und Mac abgeglichen |

SHA-256 der vollständigen Datei `wechsel.json` auf beiden Rechnern und der ersten automatischen Mac-Kopie nach dem Start

```text
037be3ed65055035d343972637032bccf73f57756550c43952d01182f0c37482
```

Der lokale historische Spielstand `data/kolonie.json` blieb unberührt. Es wurde kein Spielstand vom Mac auf den Pi übertragen.

## Loop 2 · Probe auf dem Pi

Die neue Version wurde in einem getrennten Verzeichnis geprüft. **72 von 72 Tests** bestanden. Eine Kopie des Pi-Spielstands lief mit eigenem Dateipfad und privatem Testsockel. Nachlauf, Messreihe und Tageskopie mit passendem Archiv bestanden die Prüfung.

Die alte und die neue Version rechneten auf Kopien desselben Ausgangsstands 24 Stunden voraus. Ohne Gabe des optionalen Tropfens waren alle bisherigen Simulationswerte identisch, einschließlich der Zufallszustände. Beim Vergleich wurden nur die zwei neuen Transportangaben zu Quelle und Markierung ausgeklammert. Keine dieser vorausberechneten Kopien ging in den Betrieb ein.

## Loop 3 · Umstellung

Um 18:18:52 Uhr wurde ausschließlich der Formica-Dienst angehalten. Nach der letzten Sicherung wurden die geprüften Programmdateien gemäß Dateiliste übertragen. Der Datenordner, der Socketpfad, der Timer, die Startkonfiguration und die installierten Abhängigkeiten blieben bestehen. Nach der Prüfung aller 52 Dateien und dem erneuten Vergleich des Spielstands startete der Dienst. Der auf dem Mac bereits laufende Client wurde ebenfalls neu gestartet, damit er die neue Oberfläche ausliefert.

| Merkmal | Direkt vor und nach dem Wechsel |
| --- | --- |
| Gründung | 29.12.2026 um 14:41:14 MEZ |
| Bestand | 1 Königin, 20 Arbeiterinnen, 2 Eier, 100 % Gesundheit |
| Erstes Ei | Gelegt am 30.12. um 00:33:14, in der Puppenkammer |
| Zweites Ei | Gelegt am 30.12. um 14:55:14, in der Puppenkammer |
| Versorgung | 98 Lieferungen, 4 Mahlzeiten der Königin |
| Historie | 38 Tagebucheinträge, 2 gespeicherte Aktionsbestätigungen |
| Jahreslauf | Kolonieaufbau bis 1. Juni 2027 um 00:00 MEZ, erster Winter weiterhin ausgesetzt |

## Loop 4 · Prüfung im Betrieb

In einem separaten Chrome-Profil auf dem Mac waren für die laufende Kolonie ausschließlich lesende API-Aufrufe zugelassen. Die Prüfung umfasste die Pi-Verbindung, Pflegeansicht, beide Eiablagezeiten, 20 Lebensläufe der Arbeiterinnen, die 3D-Kamera am ersten Ei, den Jahresvergleich und den JSON-Export. Die tatsächliche Kolonie erhielt keine Pflegeaktion und keinen Zuckertropfen.

An einer getrennten Kopie mit dem neuen Messarchiv wurden die Gabe eines Tropfens, ein Neustart und eine Wiederholung derselben Aktionskennung geprüft. Der Server verbuchte die Gabe genau einmal. Auch die Sicherung aus Spielstand und Messarchiv wurde auf dieser Kopie geprüft. Die beiden älteren Tagesstände ließen sich mit der neuen Version lesen.

Die Detailmessungen beginnen beim übernommenen Stand um 18:18:14 MEZ. Frühere Ablagezeiten stammen aus dem Spielstand. Die älteren Kammerverläufe und Transportentscheidungen fehlen und werden im Export als Lücke geführt. Beim ersten sichtbaren Besuch beginnt die persönliche Besuchsmarke im jeweiligen Browserprofil.

## Loop 5 · Fünf Minutenschritte im Dauerbetrieb

Jeder einzelne Stand von 18:19 bis 18:23 Uhr stimmte mit der Nachrechnung aus `wechsel.json` überein. Auch die gespeicherte Messreihe entsprach der Referenz. Die Entwicklung beider Eier lief weiter. Der Watchdog wurde regelmäßig bedient, es gab keine automatischen Neustarts.

| Messzeit MEZ | Temperatur der Puppenkammer | Modellfeuchte | Belegung |
| --- | ---: | ---: | --- |
| 18:18:14 | 24,34 °C | 70,95 Punkte | 2 Eier |
| 18:23:14 | 24,32 °C | 70,95 Punkte | 2 Eier |

Der Stand um 18:23:14 Uhr wurde zusätzlich unter `data/phase2-start-20261230-181642/` auf dem Pi und auf dem Mac gesichert. Das Paar aus `kolonie.json` und `kolonie.json.observations.gz` stimmt auf beiden Geräten mit `paar.sha256` überein. Der Mac hat den Verlauf aus der Übergabesicherung unabhängig nachgerechnet und das Paar bestätigt.

Dienst und Sicherungstimer waren aktiv und für den Systemstart eingerichtet. Die nächste reguläre Sicherung ist am **31. Dezember 2026 um 03:15 Uhr MEZ** fällig. Der nächtliche Lauf unter Phase 2 steht zum Zeitpunkt dieses Berichts noch aus.

## Betrieb und Wiederherstellung

[Formica öffnen](http://127.0.0.1:4173) oder am Mac „Formica starten.command“ verwenden. Ein bereits vor dem Wechsel geladenes Fenster benötigt einmaliges Neuladen. „Formica Phase 2 ansehen.command“ bleibt die getrennte Testkolonie.

Die Prüfung des Übergangs lässt sich auf dem Mac im Projektordner ohne Zugriff auf die laufende Kolonie wiederholen. Die Nachrechnung verwendet den Programmstand der Umstellung.

```sh
(cd data/vor-phase2-20261230-181642 && shasum -a 256 -c vorab.sha256 && shasum -a 256 -c wechsel.sha256)
(cd data/phase2-start-20261230-181642 && shasum -a 256 -c paar.sha256)
node output/phase2/pi-20261230-181642/verify-live.mjs
```

Der [Leitfaden zum Dauerbetrieb](Dauerbetrieb.md) beschreibt die Wiederherstellung. Bei Problemen zuerst den aktuellen Zustand samt Archiv sichern. Bei einem Programmfehler den Programmstand getrennt vom Spielstand prüfen. Für eine Wiederherstellung des Spielstands möglichst ein geprüftes Phase-2-Paar wählen. Ein Rücksprung zu `wechsel.json` würde spätere Pflegeaktionen und Beobachtungen verlieren. Die alte Software kennt die neue Pflegeaktion für den Tropfen nicht.

Die Prüfprotokolle auf dem Mac liegen unter `output/phase2/pi-20261230-181642/`. Besonders relevant sind `tests.log`, `probe.log`, `wechsel.log`, `monitor.log`, `cold.log`, `live-browser.log`, `service.log` und `mac-check.log`. Die Dateiliste `release.sha256` bezieht sich auf den Zeitpunkt des Wechsels. Danach wurden nur Dokumentation und Aufnahme ergänzt.
