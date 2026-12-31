# Formica · Übergabe an den nächsten Chat

Stand des lokal eingesehenen Projekts vom 30. Dezember 2026. Diese Datei enthält alle 14 Ideen, den Forschungsbezug und einen Vorschlag für den Einstieg. Sie lässt sich ohne den bisherigen Chat lesen.

## Starttext für den neuen Chat

> Ich entwickle Formica, ein virtuelles Waldterrarium für die Schwarze Wegameise (*Lasius niger*). Die Simulation läuft konsequent in Echtzeit. Eine Minute bleibt eine Minute, auch während meiner Abwesenheit. Mir ist der wissenschaftliche Anspruch wichtiger als ständige Aktivität. Ich möchte die Welt der Kolonie interessanter machen und auch nach Monaten noch etwas entdecken können.
>
> Nutze diese Übergabe als Grundlage. Prüfe bei Projektzugriff, welche Ideen inzwischen umgesetzt sind. Empfiehl mir den nächsten überschaubaren Schritt und beschreibe, was ich beobachten kann, welche Daten dafür fehlen und wie wir die Aussage prüfen können. Berücksichtige besonders den Morgenbericht, die Entwicklung eines einzelnen Eis und die zweite Futterstelle. Trenne Forschungsbefunde, Annahmen des Modells und Gestaltungsideen. Die Reihenfolge ist ein Vorschlag. Die Übergabe selbst erteilt keinen Auftrag, die laufende Kolonie zu verändern.

## Was feststeht

- **Echtzeit und Eigenständigkeit.** Ein Tag dauert 24 Stunden. Der Halter gestaltet die Umgebung, füttert und befeuchtet. Die Tiere wählen ihre Aufgaben und Wege selbst. Ruhephasen gehören dazu. Das Öffnen des Terrariums löst keine Sonderereignisse aus.
- **Wissenschaftlicher Anspruch.** Die Simulation soll überprüfbare Fragen aufwerfen. Ergebnisse aus dem Modell werden als solche kenntlich gemacht. Exakte biologische Gültigkeit folgt weder aus der Echtzeit noch aus einer plausiblen Darstellung.
- **Projektstand.** Die aktive Kolonie läuft laut Projektdokumentation auf einem Raspberry Pi 5. Der Mac zeigt die 3D-Welt im Browser. Der Server bilanziert in Minutenschritten und holt verstrichene Zeit nach. Die große Vorschau ist vom echten Spielstand getrennt.
- **Vorhanden.** Königin und 20 Arbeiterinnen zum Start, einzelne Tiere mit Wegerinnerung, Duftspuren, Nahrungstausch, Brutpflege, lokale Kammerwerte und Umlagerung, Pflegeprognosen, Tagebuch, verbundene Becken und vorgegebene Grabgänge. Der lokale Quellcode enthält inzwischen auch die Winterruhe. Den Versionsstand auf dem Pi habe ich für diese Übergabe nicht geprüft.

## Wo anfangen?

**Erste Empfehlung für die Umsetzung** ist ein Bericht seit dem letzten Besuch mit Kammerverlauf. Er nutzt vorhandene Prozesse und macht sichtbar, was in Abwesenheit geschieht. Das erste Untersuchungsbeispiel weiter unten verknüpft Befeuchtung und Bruttransport. In der Winterruhe eignen sich zunächst Wasserverbrauch und Reserven. Den letzten Besuch je Betrachter speichern, damit automatische Statusabfragen den Bericht nicht zurücksetzen.

**Langfristiges Ziel** ist die Geschichte eines einzigen Eis. Heute ist es bei der Königin, morgen vielleicht in einer anderen Kammer. Wochen später kann man genau der Arbeiterin folgen, die daraus geschlüpft ist. Die zweite Futterstelle eröffnet anschließend mehrere Fragen zur Wahl zwischen bekannten und neuen Wegen.

## Falls der neue Chat Zugriff auf das Projekt hat

Zuerst `README.md`, `Konzept/Beobachtungen.md`, `Konzept/Verhalten.md` und `Konzept/Zeitmodell.md` mit dem aktuellen Code abgleichen. Diese Übergabe aktualisiert insbesondere Idee 14 der ursprünglichen Sammlung. Dateinamen im Text sind relativ zum Projektordner. Die Quellen im Internet sind direkt verlinkt.

Für eine spätere Umsetzung sind `simulation.js` für Zeit und Tagebuch, `behaviour.js` für Entscheidungen, `climate.js` für Kammern, `biology.js` für die Brut, `nutrition.js` für Nahrung, `seasons.js` für den Jahreslauf und `storage.js` für die Speicherung relevant. Tests mit separatem Spielstand über `FORMICA_SAVE` und eigenem Port ausführen. Die lokale alte Koloniedatei darf den aktiven Pi-Spielstand niemals überschreiben. Diese Übergabe enthält keine Spielstände oder Zugangsdaten.

---

## Was ein kurzer Besuch zeigen kann

> **Beispiel für einen Morgenbericht · erfundene Daten**
>
> Seit gestern um 21:10 Uhr sind zwei Larven geschlüpft. Eine liegt noch in der Eikammer. Die andere hat Arbeiterin 12 um 05:42 Uhr in die Larvenkammer getragen.  
> **Larve jetzt ansehen** · **Kammern um 05:42 vergleichen**
>
> Auf der Rampe war zwischen 02:00 und 03:00 Uhr mehr Verkehr als am Abend. Neun der zwölf Rückwege gingen auf dieselben zwei Tiere zurück.  
> **Die beiden Sammlerinnen zeigen**

Der erste Klick führt in die Gegenwart. Der zweite öffnet gespeicherte Messwerte mit Zeitstempel. Ein ruhiger Morgen kann genauso aufschlussreich sein, etwa wenn trotz veränderter Feuchte die gesamte Brut am selben Platz geblieben ist. Fehlen Aufzeichnungen, bleibt der Zeitraum als Lücke sichtbar.

## 1 · Mit der heutigen Kolonie anfangen

Die ersten fünf Ideen erweitern die Beobachtungsmöglichkeiten. Die Regeln für das Verhalten können dabei unverändert bleiben.

| Idee | Was man entdecken kann | Was zusätzlich aufgezeichnet werden müsste |
| --- | --- | --- |
| **1. Vom Ei zur Sammlerin** | Ein Ei im Bild vormerken und später seine Stationen, den Schlupf, die erste Brutpflege und den ersten Ausflug wiederfinden. | Dauerhafte Zuordnung vom Bruttier zur Arbeiterin. Bei älteren Einträgen mit mehreren Bruttieren nur die gemeinsame Geschichte zeigen. |
| **2. Nach dem Befeuchten** | Auf derselben Zeitachse sehen, wie sich die Feuchte in zwei Kammern verändert und wann Brut den Ort wechselt. Auch eine ausgebliebene Umlagerung ist ein Ergebnis. | Pflegezeitpunkt, Kammerwerte, Belegung, Beginn der Entscheidung und tatsächliches Absetzen. Erstablagen getrennt zählen. |
| **3. Wer kennt den Weg?** | Zwei Sammlerinnen auswählen und ihre letzten Wege übereinanderlegen. Nutzt eine stets denselben Zugang zur Schale, während die andere wechselt? | Je Ausflug Tier, Wegfolge, Abzweigungen, Fund und Rückkehr mit oder ohne Ladung. |
| **4. Wer füttert wen?** | Nach einer Lieferung die tatsächlichen Kontakte zwischen Arbeiterinnen aufleuchten lassen. Welches Tier gibt häufig Nahrung weiter? | Zeitpunkt, Geberin, Empfängerin und übertragene Menge. Der gemeinsame Vorratsausgleich erlaubt derzeit keine lückenlose Herkunft eines bestimmten Zuckertropfens. |
| **5. Ein fester Blick durchs Glas** | Eine selbst gewählte Kameraposition speichern und heute mit demselben Ausschnitt vor einer Woche vergleichen. So fällt selbst ein kleiner Fortschritt am Grabgang auf. | Kameraposition und datierte Ansichten beim Besuch. Für Zeiten ohne geöffneten Browser später ausgewählte Zustände kompakt speichern und rekonstruierte Ansichten kennzeichnen. |

Der Pi verwaltet einzelne Tiere, Wege, Kontaktvorgänge und Brutorte. Der Kammervergleich (`climate.js`) berücksichtigt Temperatur, Feuchte und Belegung. Das Tagebuch (`simulation.js`) fasst 120 Meldungen, und Brutumlagerungen (`behaviour.js`) werden darin zeitlich zusammengefasst. Für Auswertungen brauchen wir deshalb eigene, gezielte Aufzeichnungen. Das Tagebuch darf lesbar bleiben.

## 2 · Draußen entstehen Entscheidungen

### 6. Eine zweite Futterstelle im Moos

Ein kleiner Tropfen liegt hinter einem Moospolster, die vertraute Schale bleibt erreichbar. Eine Kundschafterin findet den Tropfen, trinkt und sucht vielleicht gleich weiter. Ob weitere Tiere folgen, soll sich aus ihren Rückwegen ergeben. Der Tropfen wird sichtbar kleiner.

Bei *Lasius niger* beeinflusste das angebotene Volumen, wie viele Kundschafterinnen eine Spur legten. Wenn sie markierten, hing die Intensität im Versuch nicht vom Volumen ab. [Mailleux et al., How do ants assess food volume?](https://www.sciencedirect.com/science/article/abs/pii/S0003347200913964)

Heute koppelt `nutrition.js` auch die Stärke der Markierung an den Ertrag. Bei der Erweiterung die Entscheidung zu markieren und die Stärke pro Markierung getrennt prüfen. Zunächst zwei feste, erreichbare Stellen mit eigener Füllmenge und eigener Wegerinnerung einführen. Freies Platzieren kann folgen.

### 7. Die Straße verändert sich in der Dämmerung

Das Licht in der Arena nimmt mit der Uhrzeit ab. An einer Gabelung führt der vertraute Weg nach links, die frischere Duftspur nach rechts. Dieselbe erfahrene Sammlerin könnte abends anders abbiegen als mittags. Beobachtbar wird das mit einer dezenten Markierung der letzten Wegwahl.

Bei geringerem Licht orientierten sich *Lasius niger* im Versuch stärker an Duftspuren und markierten häufiger. [Copy when uncertain](https://www.sciencedirect.com/science/article/abs/pii/S0003347219302520). Für Formica wären die Lichtkurve und ihre Gewichtung eigene Annahmen. Die Bildschirmhelligkeit und eine virtuelle Nachtsicht bleiben reine Anzeigeoptionen.

### 8. Gegenverkehr auf der Rampe

Zwei Arbeiterinnen begegnen sich in der Röhre. Eine hält kurz an, die andere passiert sie mit Ladung. Bei mehr Betrieb könnte die Kolonie einen zweiten Weg häufiger nutzen. Der erste kleine Schritt wäre ein Zähler für Begegnungen und Wartezeiten an der schmalsten Stelle. Vorfahrtsregeln bleiben eine zu prüfende Modellidee.

In Versuchen mit *Lasius niger* markierten bei hohem Andrang weniger Tiere den Weg. [Czaczkes et al., Negative feedback in ants](https://pubmed.ncbi.nlm.nih.gov/23365196/). Deshalb den Anteil markierender Heimkehrerinnen je Verkehrsaufkommen messen. Auch bei sinkendem Anteil kann die gesamte Spur stärker werden.

### 9. Ein neuer Geschmack am vertrauten Ort

Nach mehreren Besuchen ändert sich das Aroma der Zuckerlösung bei gleichem Zuckergehalt. Akzeptieren erfahrene Sammlerinnen die Nahrung genauso häufig wie zuvor? Zeigen sie ein anderes Verhalten als Erstbesucherinnen? Ein Beobachtungsblatt stellt vergleichbare Besuche mit gleichbleibendem Aroma daneben.

Bei einem unerwarteten Aromatausch nach drei Besuchen nahmen Ameisen die Lösung im Versuch seltener an und markierten weniger. [Tasting the unexpected](https://pmc.ncbi.nlm.nih.gov/articles/PMC6170749/). Voraussetzung für die Idee ist, dass Tiere eine Quelle auch wieder verlassen können, ohne Nahrung aufzunehmen.

### 10. Die obere und die untere Schale

Ein Ast führt hinauf, eine kleine Mulde hinunter. Die Wege sind gleich lang, die Tropfen gleich groß. Mit welcher Last kommt die Kolonie häufiger zurück? Ein Seitenwechsel hilft, eine Vorliebe für links oder rechts zu erkennen.

Bei gleichzeitig angebotenen Quellen bevorzugten *Lasius niger* im untersuchten Aufbau die höher gelegene Quelle. [Effect of the land area elevation on the collective choice in ants](https://doi.org/10.1038/s41598-017-08592-9). Besonders interessant als **unabhängiger Vergleich**. Zuerst prüfen, was allein aus Gelände, Laufwegen und Rückmeldungen entsteht. Die obere Schale bekommt keinen fest eingebauten Bonus.

## 3 · Eine Welt, die über Monate Spuren behält

### 11. Eine Bohnenpflanze mit Blattläusen

In der Wiesenarena wächst ein junger Trieb. Unter einem Blatt sitzt eine kleine Gruppe Schwarzer Bohnenläuse. Eine Arbeiterin steigt am Stängel auf und nimmt einen Honigtautropfen auf. Einige Tage später lohnt sich der Weg vielleicht häufiger als der Gang zur Schale.

Die Beziehung zwischen *Lasius niger*, *Aphis fabae* und Ackerbohnen wurde im Freiland und in Versuchen mit Topfpflanzen untersucht. [Studie zum Besuch von Blattlauskolonien](https://pubmed.ncbi.nlm.nih.gov/32427843/). Für den Anfang reichen ein begehbarer Stängel, ein Blatt und begrenzt nachgebildeter Honigtau. Den Zucker in der normalen Nahrungsbilanz verbuchen. Die Pflanze kann die Eiweißversorgung nicht übernehmen. Wachstum und Tropfenrate wären eigene Modellparameter.

### 12. Der Aushub verrät, wo gegraben wird

Vor dem Nest entsteht ein kleiner Fächer aus Körnchen. An seiner Farbe kann man ahnen, wann die Arbeiterinnen eine hellere Bodenschicht erreicht haben. Zuerst jeden abgeschlossenen Grababschnitt mit sichtbarem Aushub verbinden. Später in einem kleinen Bereich hinter der Scheibe zwei Substrate anbieten und die entstehende Gangform über Wochen vergleichen.

Die Beschaffenheit des Materials beeinflusste die Form des Nestes im Grabversuch. [Toffin et al., Excavated substrate modulates growth instability during nest building in ants](https://pubmed.ncbi.nlm.nih.gov/20410036/). Farbe und Körnchenzahl dienen zunächst der Darstellung. Die heutigen vorgegebenen Gänge (`modules.js`) erlauben noch keine Aussage über freie Formwahl.

### 13. Das Nest bekommt Gebrauchsspuren

Der bereits vorhandene Abfallplatz draußen wächst mit jedem Transport. Im Nest können sich über Wochen einzelne dunkle Stellen herausbilden. Bei einem Vergleich zweier datierter Ansichten sieht man, ob die Stellen ortsfest bleiben.

In Gipsnestern mit *Lasius niger* fanden Forschende abgegrenzte Kotplätze, räumlich getrennt von den Abfallhaufen draußen. [Nest Etiquette mit Fotos der untersuchten Nester](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0118376). Ob solche Stellen im Erdnest sichtbar wären, bleibt offen. Daraus folgt kein automatischer Gesundheitsschaden.

### 14. Den ersten Winter dokumentieren und auswerten

Die Kolonie erlebt ihren ersten Jahreswechsel. Im Monatsvergleich sieht man, wann die letzte neue Brut hinzukam, welche Kammern belegt blieben und wann der erste längere Ausflug im Frühjahr stattfand. In ruhigen Wochen lohnt der Blick auf Veränderungen der Vorräte und die eigenen Beobachtungsnotizen.

Der lokale Code enthält inzwischen einen Jahreslauf mit Wintervorbereitung, Abkühlung, Winterruhe und Frühjahr (`seasons.js`). Aktivität, Eiablage, Larvenentwicklung und Verbrauch ändern sich mit der Jahreszeit. Für die Auswertung die tatsächliche Phase der Kolonie und den Kalender getrennt erfassen. Bei einer Bestandskolonie kann der erste Winter durch die Übergangsphase kürzer ausfallen. Ein im Winter fehlender Ausflug kann zur vorgesehenen Ruhe gehören.

Offen ist ein Jahresvergleich mit Beginn und Ende der Ruhe, Körperreserven, Wasserverbrauch, erster Eiablage und erstem Ausflug nach der Ruhe. Unbekannte Zeitpunkte bleiben offen. Eine [Überwinterungsstudie an Lasius niger](https://pubmed.ncbi.nlm.nih.gov/25774034/) fand unterschiedliche Effekte auf Arbeiterinnen und Königinnen. Die genauen Übergänge und Verbrauchsfaktoren sind Modellannahmen.

## Der erste Beobachtungsversuch

**Wie oft folgt auf eine reguläre Nestbefeuchtung eine Umlagerung bereits abgelegter Brut?**

1. Vorab zwei gleich lange Beobachtungsfenster wählen, zum Beispiel die sechs Stunden vor und die sechs Stunden nach jeder ohnehin nötigen Befeuchtung. Die sechs Stunden sind eine Auswertungsentscheidung. Pflege bleibt bedarfsabhängig.
2. Alle fünf Minuten Kammerwerte und Belegung pro Stadium sichern. Transporte einzeln mit Quellraum, Zielraum, Stadium, Entscheidung, Absetzen und den zugehörigen Modellwerten festhalten. Erstablagen separat ausweisen.
3. Je Fenster die Zahl der zu Beginn vorhandenen Bruttiere und den Anteil davon zeigen, der mindestens einmal den Raum wechselte. Mehrfachtransporte zusätzlich zählen. Leere Fenster, unvollständige Daten und Zeiträume ohne Ortswechsel unterscheiden.
4. Zum Vergleich dieselben Uhrzeiten an Tagen ohne Befeuchtung betrachten. Jahresphase, Tagesgang, neue Kammern, Belegungsänderungen und Stadienwechsel können das Ergebnis beeinflussen. Bei wenigen Beobachtungen die einzelnen Verläufe zeigen.
5. Die Entscheidung im Modell erklären. Der aktuelle Vorteil eines Zielraums muss bei regulären Umlagerungen mindestens 15 Minuten anhalten. Beschäftigte Pflegerinnen können den Transport weiter verzögern. Diese Regel ist eine Modellannahme (`Konzept/Verhalten.md, Abschnitt Kammerklima`).

Der Versuch beschreibt das Verhalten **dieser simulierten Kolonie**. Ein Vergleich mit Beobachtungen an realen Tieren wäre ein eigener Schritt. Hundert Transporte einer Kolonie sind keine hundert unabhängigen Kolonien.

## Empfohlene Reihenfolge

1. **Morgenbericht und Kammerverlauf.** Nur die für den ersten Versuch nötigen Werte speichern. Die Ansicht soll auch Tage ohne Transporte verständlich zeigen.
2. **Vom Ei zur Sammlerin.** Einen Lebenslauf über die Stadien hinweg erhalten. Bei den 20 eingezogenen Tieren nur die Zeit seit Einzug angeben. Unbekannte Vorgeschichte bleibt offen.
3. **Zwei Futterstellen.** Damit werden Wegtreue, Dämmerung, Gedränge, Höhenunterschiede und später die Blattlauskolonie mit derselben Grundlage untersuchbar.
4. **Sichtbarer Aushub und Jahreslauf.** Die Landschaft darf mit der Kolonie altern. Für den Winter die vorhandenen Regeln und ihre Auswirkungen dokumentieren.

### Anregungen aus anderen Projekten

Für den Morgenbericht lohnt der Blick auf [AntFarm – Legions of the Unseen](https://khwanjai.itch.io/antfarm-legion-of-the-unseen), für das Beobachten einzelner Tiere auf [Formicarium](https://apps.apple.com/de/app/formicarium-ameisenfarm/id6841089415). Das angekündigte [Nestmaker](https://store.steampowered.com/app/5689470/Nestmaker_Ant_Colony_Terrarium/) zeigt die Idee eines bepflanzten Beckens mit lokalem Klima. Der [Quellcode von Antfarm](https://github.com/kl3mta3/Antfarm) bietet einen technischen Vergleich für den Nestbau. Biologische Aussagen stützen sich auf die bei den Ideen verlinkten Untersuchungen.

### Woran wir die Qualität erkennen

- **Gleicher Verlauf.** Mit und ohne geöffnete Beobachtungsansicht müssen Zustand und Zufallsfolgen identisch bleiben. Dasselbe gilt für laufenden Betrieb und Nachlauf nach einem Neustart.
- **Nachvollziehbare Werte.** Jeder Bericht unterscheidet gespeicherte Ereignisse, berechnete Größen und Vermutungen. Ein Export enthält Zeitstempel mit Zeitzone, Einheiten, Modellversion und Lücken. Relative Feuchtepunkte im Modell sind keine gemessene relative Luftfeuchte.
- **Begrenzter Speicher.** Kurze Verläufe in voller Auflösung, ältere Werte als Tagesübersichten. Besondere Lebensereignisse gesondert erhalten. Bei einer Lücke im Archiv läuft die Kolonie weiter.
- **Unabhängige Prüfung.** Für neue Verhaltensregeln vorab festhalten, welcher Versuch die Parameter liefert und mit welchen anderen Beobachtungen man das Ergebnis vergleichen möchte. Eine einprogrammierte Regel kann ihren eigenen biologischen Wahrheitsgehalt nicht bestätigen.
