# Pflege und Verbrauchsprognosen

Die Übersicht nennt die nächste Kontrolle. Unter **Pflege** führen die Ortsnamen und die Links der Warnungen direkt zur passenden Kameraansicht. Die getrennten Schaltflächen **Füttern**, **Befeuchten** und **Auffüllen** verändern die Umgebung. Ein Kamerawechsel löst keine Pflege aus.

## Wann die Simulation warnt

| Anzeige | Bedeutung |
| --- | --- |
| Gut versorgt | Die nächste Kontrolle wird anhand der frühesten erwarteten Pflegeschwelle vorgeschlagen. |
| Heute prüfen | Die Schätzung lässt erwarten, dass eine Schwelle innerhalb von 24 Stunden erreicht werden könnte. |
| Pflege empfohlen | Höchstens 25 % Futter oder Wasser, höchstens 52 % Nestfeuchte oder ein Versorgungsproblem im Nest. |
| Dringend | Zum Beispiel eine leere Tränke, weniger als 38 % Nestfeuchte oder eine leere Schale bei erschöpftem Zuckervorrat. |

Die Markierung im Balken zeigt die Pflegeschwelle. Die Zeit daneben bezieht sich zunächst auf diese Schwelle und danach auf eine leere Schale, eine leere Tränke oder die kritische Nestfeuchte. Der Abschnitt **Verbrauchsprognose** erläutert die täglichen Raten in Prozentpunkten und den Zeitraum bis zum kritischen Wert. Bei einem Verbindungsabbruch gilt die letzte bestätigte Messung.

## Wie die Schätzung entsteht

Der Pi summiert jede Simulationsminute den Rückgang der Ressourcen in bis zu 24 Stundenblöcken. Nachfüllen und Befeuchten gehen getrennt vom Verbrauch in den Spielstand ein. Vorhandene Spielstände starten mit einer Modellschätzung. Mit wachsendem Messzeitraum erhält der beobachtete Verbrauch bis zu 65 % Gewicht. Der übrige Anteil stammt aus dem aktuellen Modell mit Arbeiterinnenzahl, Larvenzahl, Temperaturverlauf und Ernährungsbedarf.

Wasser und Feuchte haben unterschiedliche Raten. Beim Futter zählen Schale, bereits aufgenommene Lasten, Zuckervorrat, Eiweiß und die Reserve der Königin gemeinsam. Eine Lieferung wird dadurch nicht ein zweites Mal als Verbrauch gezählt. Der erwartete Füllstand der Sozialmägen berücksichtigt die schubweise Sammlung. Die Zuckerreichweite im Nest ist eine separate Schätzung für den Fall, dass kein weiterer Zucker eintrifft.

Die Zeitspannen sind Planungswerte im Spiel. Sie berücksichtigen mindestens 7 % Abweichung für den Wasserverbrauch, 10 % für die Trocknung und 18 % für die Nahrung. Diese gewählten Spielparameter sind keine statistisch abgesicherten Grenzen. Neue Brut, stark veränderte Bestände und einzelne Sammelphasen können die Reichweite verschieben.

Hinweise erscheinen in Formica. Es werden keine externen Nachrichten verschickt und die Simulation übernimmt keine Pflege.
