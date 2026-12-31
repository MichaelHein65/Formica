# Ein Jahr in zwei Kolonien

[Read in English](Year.md)

Im Februar hat die warm gestartete Kolonie erst sieben Arbeiterinnen mehr als bei der Gründung. Im Nest liegen aber schon 80 Eier, 48 Larven und 31 Puppen. Bis Ende April steigt die Zahl der Arbeiterinnen auf 203. Wer das Wachstum früh erkennen möchte, sollte die Brut zählen.

![Die unteren Kammern im April](bilder/april.jpg)

## Was wurde gerechnet?

**A · Warmer Start.** Ausgangspunkt war eine geprüfte lokale Sicherung vom 31. Dezember 2026 um 10:02 Uhr MEZ. Die Kolonie hatte 20 Arbeiterinnen und zwei Eier. Der gespeicherte Kolonieaufbau hält das Nest bis zum 1. Juni warm. Die Sicherung selbst bleibt privat.

**B · Winterstart.** Am 31. Dezember 2026 um 10:00 Uhr MEZ erzeugt `found()` eine neue Kolonie mit 20 Arbeiterinnen, ohne Brut und mit 95 % Körperreserven. Der feste Startzeitpunkt macht diesen Lauf reproduzierbar.

Beide Läufe verwenden [dieselben Modellregeln](../simulation.js). Alle sechs Stunden prüft das [Skript](../scripts/jahr.mjs) den Zustand und führt bei Bedarf die vorhandenen Pflegeaktionen aus. Unter 45 % füllt es die Schale, unter 40 % die Tränke. Unter 62 Feuchtepunkten befeuchtet es das Nest. Keine zusätzliche Zuckerquelle, keine dritte Arena. Anschließend rechnet es sechs Stunden in Minutenschritten weiter. Die Beobachtungspunkte liegen jeweils am ersten Kontrollzeitpunkt des letzten Monatstags nach fester MEZ.

Die Spalten für Brut zeigen **Eier / Larven / Puppen**. Die Königin ist in den Arbeiterinnenzahlen nicht enthalten.

| 2027 | A · Arbeiterinnen | A · Brut | B · Arbeiterinnen | B · Brut |
| --- | ---: | ---: | ---: | ---: |
| Januar | 20 | 54 / 15 / 0 | 20 | 0 / 0 / 0 |
| Februar | 27 | 80 / 48 / 31 | 20 | 0 / 0 / 0 |
| März | 99 | 75 / 48 / 66 | 20 | 0 / 0 / 0 |
| April | 203 | 66 / 48 / 60 | 20 | 0 / 0 / 0 |
| Mai | 298 | 70 / 43 / 59 | 17 | 29 / 0 / 0 |
| Juni | 382 | 71 / 50 / 56 | 16 | 76 / 31 / 19 |
| Juli | 463 | 73 / 43 / 69 | 60 | 76 / 43 / 63 |
| August | 548 | 42 / 54 / 62 | 159 | 40 / 46 / 62 |
| September | 584 | 0 / 95 / 0 | 219 | 0 / 85 / 0 |
| Oktober | 548 | 0 / 95 / 0 | 214 | 0 / 85 / 0 |
| November | 516 | 0 / 95 / 0 | 203 | 0 / 85 / 0 |
| Dezember | 475 | 0 / 95 / 0 | 193 | 0 / 85 / 0 |

## Der Spätsommer entscheidet

Im zweiten Lauf sinkt die Zahl der Arbeiterinnen zunächst auf 16. Erst im Sommer überwiegt der Nachwuchs. Im warm gestarteten Lauf muss das Skript zwischen den Juli- und Augustwerten 124 Mal füttern. Solch intensive Pflege ist eine Annahme der Rechnung. Im Spiel musst du den Vorrat selbst im Blick behalten.

Ab dem 10. August geht die Eiablage im Modell schrittweise zurück. Ab September pausiert das Wachstum der Larven. Die letzten Eier und Puppen können sich noch entwickeln. Ende Oktober ruhen beide Kolonien bereits, obwohl die Kalenderphase erst im November „Winterruhe“ heißt.

![September im warm gestarteten Modelllauf. Helle Larvengruppen bleiben in mehreren Kammern zurück.](bilder/herbst.jpg)

Im Dezember bleiben 475 beziehungsweise 193 Arbeiterinnen. Beide Kolonien haben noch rund 72 % Körperreserve. Die Gesundheit steht an allen Monatsstichtagen bei 100 %. Sie ist ein eigener Spielwert. Einzelne Arbeiterinnen erreichen weiterhin ihr Lebensende.

## Mit eigenen Daten vergleichen

```sh
node scripts/jahr.mjs > winterstart.csv
node scripts/jahr.mjs "pfad/zur/kopie.json" > eigener-lauf.csv
```

Der zweite Aufruf erwartet eine gültige Sicherung aus Formica. Verwende eine separate Kopie. Wähle für die Ausgabe einen neuen Dateinamen. Das Skript liest nur diese Kopie ein und berechnet bis zum letzten Tag des Folgejahres oder bis die Kolonie erlischt. Ein Durchlauf kann mehrere Minuten dauern.

- [Aufbau.csv](Aufbau.csv) und [Winterstart.csv](Winterstart.csv) enthalten die beiden vollständigen Reihen. `Ruhe` ist 1 bei tatsächlicher Ruhe und sonst 0. Gesundheit und Reserven sind gerundete Prozentwerte.
- `Grabgang1` und `Grabgang2` messen Arbeitsfortschritt von 0 bis 144. `Futter`, `Wasser` und `Nest` zählen die jeweiligen Pflegeaktionen seit Beginn des Laufs.
- Die Szenen im [Handbuch](../output/pdf/Formica-Handbuch.pdf) zeigen den warm gestarteten Lauf, die Demo und gekennzeichnete Vorschauen. Die Aufnahmen verwenden die Projektmodelle mit angepasstem Licht und Kamerawinkel.
- Der Testbereich der 3D-Ansicht reicht bis 250 Arbeiterinnen. Der warme Lauf überschreitet ihn ab dem Maiwert. Beide Kolonien unterscheiden sich auch bei den gespeicherten Zufallswerten. Der Abstand der Kurven lässt sich deshalb nicht allein der verschobenen Winterruhe zuschreiben.
