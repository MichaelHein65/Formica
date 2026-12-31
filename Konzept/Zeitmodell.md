# Echtzeit für Lasius niger

Eine reale Sekunde entspricht einer Simulationssekunde. Die 3D-Ansicht und der Server nutzen dieselben Weglängen und Zeitpläne. Der Server bilanziert Transport, Versorgung, Eiablage und Entwicklung in ganzen Minuten. Er holt verstrichene Minuten beim Neustart nach. Die Bildrate verändert die Dauer nicht.

## Wege und Pausen

Eine 3D-Einheit entspricht 3 mm. Der Weg zur Futterschale hängt von Startplatz, Abzweigungen und Geländeprofil ab. Sammlerinnen laufen im Modell mit 15,6 bis 20,4 mm/s, Kundschafterinnen mit 5 bis 11 mm/s. Die Aufnahme dauert 58 bis 92 Sekunden. Beim Folgen zeigt die Kamera die Geschwindigkeit während des Laufens an.

Als Anhaltspunkt dient [Effect of the land area elevation on the collective choice in ants, Abb. 3 und Tabelle 3](https://www.nature.com/articles/s41598-017-08592-9). Im Versuch legten die Tiere 15 cm in durchschnittlich rund acht Sekunden zurück. Die Aufenthaltszeiten beziehen sich auf zuvor ausgehungerte Kolonien an einer Zuckerlösung. Die Übertragung auf die Futterstelle im Terrarium und die genaue Streuung sind Annahmen.

Eine Sammlerin gibt die Ladung im Nest ab. Nach der Rückkehr liegt die Sperrzeit für einen weiteren Außeneinsatz bei einer bis sechs Minuten, bei ausgeprägtem Mangel bei 25 bis 145 Sekunden. Ruhephasen, Aufgaben, Alter und Erschöpfung beeinflussen die tatsächliche Pause. [Details zum Verhaltensmodell](Verhalten.md)

## Wie die Kolonie Nahrung verteilt

Eine Rückkehr ins Nest zählt als Lieferung. Eine Fütterung der Königin zählt erst, wenn eine Arbeiterin ihr bei Bedarf einen Teil der gespeicherten Nahrung übergibt. Die Anzeige unter **Futterverteilung** unterscheidet beide Vorgänge.

- **Futterschale** bezeichnet das verfügbare Futter in der Wiesenarena. Ein Klick auf „Füttern“ bietet Zucker und Eiweiß gemeinsam an. Die Menge wird erst bei der Aufnahme abgezogen. Futter auf dem Rückweg ist weder in der Schale noch im Nest verfügbar.
- **Zuckervorrat** beschreibt, wie voll die Kröpfe der Arbeiterinnen zusammen sind. Das Modell fasst sie zu einem gemeinsamen Speicher zusammen. Bei vielen gefüllten Kröpfen setzen die Sammlerinnen die Zuckerbeschaffung aus. Ist die Schale leer, versorgt der Vorrat die Kolonie weiter, bis er aufgebraucht ist.
- **Sättigung der Königin** ist eine eigene Größe. Die Königin verbraucht Energie, auch wenn gerade keine Sammlerin unterwegs ist. Bei einem Besuch einer Pflegerin kann sie eine kleine Portion erhalten. Diese Menge wird aus dem gemeinsamen Vorrat abgezogen. Eine Mahlzeit erscheint im Tagebuch.
- **Eiweiß** erreicht das Nest als separate Ladung. Sein Bedarf wächst mit der Zahl der Larven. Es verliert mit der Zeit an Verfügbarkeit. Bei Mangel verlangsamt sich das Larvenwachstum und die Eiablage pausiert.

### Beobachtungen und Modellannahmen

[Mailleux et al.](https://comptes-rendus.academie-sciences.fr/biologies/articles/en/10.1016/j.crvi.2008.10.005/) untersuchten, wie viel Flüssigkeit Sammlerinnen von *Lasius niger* im Kropf transportieren. [Buffin et al.](https://doi.org/10.1007/s00040-010-0133-y) untersuchten Unterschiede beim Nahrungsaustausch zwischen Arbeiterinnen dieser Art. Beim Modell für die Rückkopplung zwischen Vorrat und Sammelaktivität dient eine [Studie an Camponotus sanctus](https://elifesciences.org/articles/77659) als Orientierung.

Der Prototyp arbeitet mit relativen Portionen. Er kennt keine gemessenen Kalorien oder individuellen Kropfinhalte. Die Kapazität hängt von der Zahl der Arbeiterinnen ab. Ab etwa 82 % Füllstand einschließlich eingeplanter Ladungen pausiert das Zuckersammeln, bei etwa 68 % setzt es wieder ein. Die Königin erhält bei höchstens 65 % Sättigung bis zu acht Prozentpunkte pro Mahlzeit. Auch diese Grenzwerte und die Verbrauchsraten sind Modellannahmen. Die Futterstelle hat einen gemeinsamen Füllstand für beide Nahrungsarten.

Bei der Umstellung bleiben die bisherige Sättigung der Königin, die Futterschale und das Tagebuch erhalten. Neue Vorräte und die getrennten Zähler starten bei null. Frühere Lieferungen lassen sich rückwirkend keiner Mahlzeit zuordnen.

## Eiablage

Die Königin legt einzelne Eier. Bei ausreichender Versorgung sinkt die verbleibende Zeit bis zum nächsten Ei entsprechend einer mittleren Legeleistung von 1,5 Eiern pro Tag ohne Larven und 3,3 Eiern pro Tag mit Larven. Das entspricht im Mittel etwa 16 bzw. 7,3 Stunden. Die tatsächlich ausgelosten Abstände schwanken zwischen 35 und 165 Prozent des jeweiligen Mittelwerts. Bei unzureichender Versorgung verlangsamt sich die Eiablage oder pausiert. Das gespeicherte Zufallsmodell sorgt für denselben Verlauf nach einem Neustart.

Bei [Majidifar et al., Abb. 4a](https://openscience.ub.uni-mainz.de/server/api/core/bitstreams/c610599c-681f-4e3d-b4d1-b658f6d65ef8/content#page=11) liegen die Eizahlen der älteren Königinnen nach fünf Versuchstagen ohne Larven bei etwa sieben bis acht, mit fünf Larven bei ungefähr 16 bis 17. Diese Königinnen hatten bereits mindestens fünf Arbeiterinnen hervorgebracht, waren während der Messung aber ohne Arbeiterinnen. Die Tageszählungen belegen keine exakten Abstände oder Verteilungen. Sowohl die Übertragung auf eine Kolonie mit 20 Arbeiterinnen als auch der sofortige Wechsel der Rate bei der ersten Larve sind Modellannahmen.

## Jahreszeiten und Winterruhe

Die Zeit läuft auch im Winter im Verhältnis 1:1 weiter. Die Simulation verwendet einen mitteleuropäischen Standort bei 51° nördlicher Breite. Die Tageslänge folgt dem Sonnenstand im Jahreslauf. Die Berechnung verwendet durchgehend MEZ, damit die Zeitumstellung keinen Temperatursprung erzeugt. Die Beleuchtung folgt dem Tageslicht mit einem schwachen Beobachtungslicht für die Nacht. Die Vorschau der großen Kolonie bleibt eine separate Sommeransicht.

| Zeitraum | Nest und Kolonie |
| --- | --- |
| April und Mai | Das Nest erwärmt sich. Oberhalb von 10,5 °C im Tagesmittel beginnen erste Ausflüge. Ab 15 °C setzen Larvenwachstum und Eiablage allmählich wieder ein. |
| Juni bis August | Die bisherigen sommerlichen Temperaturkurven gelten. Ab 10. August geht die Eiablage zurück und die Tiere legen Körperreserven an. |
| September und Oktober | Die Königin legt keine weiteren Eier. Vorhandene Eier und Puppen können ihre Entwicklung abschließen. Die Larven gehen in Diapause. Ab Mitte September sinkt die Temperatur schrittweise. |
| November bis März | Das Modell hält die Umgebung bei rund 6 °C. Keine neuen Ausflüge, Grabungen oder Bruttransporte. Wasser und Nestfeuchte müssen weiter kontrolliert werden. |

**Umstellung einer bereits aktiven Kolonie im Winter.** Ein warmer Altspielstand erhält mindestens 21 Tage Vorbereitung. Vorhandene Eier dürfen schlüpfen und Puppen ihre Entwicklung beenden. Erst dann beginnt eine dreiwöchige Abkühlung. Die erste Winterruhe fällt dadurch kürzer aus. Die Vorbereitungszeit und der Beginn der Abkühlung bleiben beim Neustart erhalten.

**Einmaliger Kolonieaufbau.** Für die aktuelle Jungkolonie entfällt die Winterruhe 2026/27. Das Nest behält bis zum 1. Juni 2027 das sommerliche Temperaturprofil und die Tageslänge folgt weiter dem Kalender. Eiablage, Brutentwicklung und Verbrauch laufen mit den normalen Raten der aktiven Saison. Der Spielstand speichert das Ende der Ausnahme. Ab dem 10. August 2027 beginnt regulär der Aufbau der Winterreserve.

**Pflege.** Die Arbeiterinnen bezahlen die Einlagerung der Körperreserven mit Zucker aus dem Nest. Bei voller Reserve stehen im Modell sechs aktive Tagesrationen zur Verfügung. In der Ruhe sinkt der Energiebedarf auf 2,2 % und der Wasserverbrauch auf 5,5 % des Sommerwerts. Die Reserve wird im Frühjahr weiter genutzt. Eine im kalten Abschnitt neu angelegte Kolonie kommt mit 95 % Körperreserve an. Eine bestehende Kolonie baut sie durch eigene Lieferungen auf. Die Futterprognose pausiert während der Sammelpause. Das Alter der Tiere und der Wasserverlust laufen weiter. Bei Vernachlässigung kann die Kolonie auch im Winter Schaden nehmen.

**Einordnung.** Die [Artbeschreibung bei Ameisenwiki](https://ameisenwiki.de/index.php/Lasius_niger) beschreibt die mitteleuropäische Winterruhe. [Kipyatkovs Übersicht](https://www.myrmecofourmis.org/sites/default/files/public/uploads/document/1/seasonal-life-cycles-and-the-forms-of-dormancy-in-ants_kipyatkov_2001_18485.pdf) behandelt die jahreszeitliche Ruhe von Königinnen und Larven. Eine [Studie zu Lasius niger](https://pubmed.ncbi.nlm.nih.gov/25774034/) verglich die Überwinterung bei 2 °C und 7–8 °C. Die genauen Termine, Schwellen, Verbrauchsfaktoren und Übergänge sind Annahmen für das virtuelle Terrarium. Die Steuerung bildet die Diapause über Kalender und Temperatur vereinfacht ab.

## Entwicklung der Brut

Für jedes Ei speichert die Simulation das erreichte Entwicklungsstadium und den Fortschritt. Die Entwicklungsrate wird je Stadium zwischen Messpunkten interpoliert. Im Sommer folgt die Umgebungstemperatur einem Tagesrhythmus von 20,2 bis 23,8 °C. Für den Fortschritt zählt die lokale Temperatur der belegten Kammer, bei frisch gelegten Eiern zunächst die der Königin. Die Anzeige unter **Zeit und Entwicklung** verwendet die Umgebungstemperatur als Vergleichswert. [Kammerklima](Verhalten.md#kammerklima) Unterhalb und oberhalb der jeweiligen Messreihe wird die Rate auf den Randwert begrenzt. Die Schätzung pro Tier variiert um bis zu sechs Prozent in der Entwicklungsrate. Fehlende Versorgung verlangsamt besonders die Larven.

| Konstante Nesttemperatur | Ei | Larve | Vorpuppe und Puppe | Gesamt |
| --- | ---: | ---: | ---: | ---: |
| 20,5 °C | 26,1 Tage | 21,1 Tage | 23,7 Tage | 70,9 Tage |
| 22 °C | 22,2 Tage | 15,9 Tage | 20,4 Tage | 58,5 Tage |
| 25 °C | 16,4 Tage | 10,0 Tage | 15,0 Tage | 41,4 Tage |

Das sind Modellwerte bei guter Versorgung. Die Messreihen in [Kipyatkov et al., Tabelle 2](https://www.researchgate.net/publication/226432262_Effect_of_Temperature_on_Rearing_of_the_First_Brood_by_the_Founder_Females_of_the_Ant_Lasius_niger_Hymenoptera_Formicidae_Latitude-Dependent_Variability_of_the_Response_Norm) stammen von der ersten Brut zweier Populationen. Für den Prototyp dient die Population aus Borisovka als Referenz. Herkunft und Versorgung beeinflussen die Übertragbarkeit.

## Lebensdauer und Grenzen

Die Arbeiterinnen erhalten individuelle Lebensdauern. Die Modellverteilung nutzt als Mittelwerte 434 Tage für frühe und 309 Tage für größere Kolonien. Die Größenordnung stammt aus [Kramer et al., Abschnitt 3.2](https://www.rug.nl/research/gelifes/tres/_pdf/kramer_etal_expgerontol_2016.pdf). Die verwendete Verteilungsform und die Umschaltung bei 75 Arbeiterinnen sind Näherungen.

Die Simulation bildet die natürliche Alterung der Königin noch nicht ab. Die numerischen Werte sind keine Anleitung für die Haltung lebender Tiere.
