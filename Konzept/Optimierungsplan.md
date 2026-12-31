# Formica · Nächste Ausbauschritte

Stand 30. Dezember 2026. Die eigene Kolonie lebt auf dem Pi 5. Der Mac zeigt die Welt und übermittelt Pflegeaktionen. Eine Minute in der Simulation bleibt eine echte Minute. Der Halter beeinflusst die Umgebung. Die Tiere entscheiden, wann sie sammeln, füttern, umziehen oder graben.

## 1 · Spielstand und Pflege absichern · umgesetzt

Der Pi sichert täglich bis zu sieben geprüfte Tagesstände. Der Mac übernimmt bei Verbindung eine aktuelle Kopie. Ein Watchdog überwacht den Dienst. Die Pflegeansicht zeigt die letzte Bestätigung und sperrt Aktionen bei Ausfall. Aktionskennungen schützen vor doppelter Ausführung. Ein älterer Stand erfordert eine bewusste Auswahl.

Die Wiederherstellung mit 24 Stunden Nachlauf, beschädigte Dateien und Abbrüche vor und nach Pflegeaktionen wurden mit separaten Testständen geprüft. [Betrieb und Wiederherstellung](Dauerbetrieb.md)

## 2 · Pflegehinweise und Verbrauchsprognosen · umgesetzt

Der Pi protokolliert bis zu 24 Stunden Verbrauch. Die Pflegeansicht schätzt die Zeit bis zur nächsten Kontrolle und zur kritischen Grenze. Sie unterscheidet die Futterstelle, Sozialmägen, Eiweißversorgung der Larven und Sättigung der Königin. Hinweise enthalten Priorität und Handlung. Ein Klick auf den Ort richtet die Kamera aus. Die Pflege bleibt beim Halter. [Berechnung und Bedienung](Pflege.md)

Tests prüfen die Priorisierung, Nachfüllvorgänge, fehlende Reserven, die Reichweite und die Folgen ausbleibender Pflege. Externe Benachrichtigungen bleiben eine optionale spätere Erweiterung.

## 3 · Brut und Arbeiterinnen in Nahaufnahme · umgesetzt

Eier, Larven und Kokons haben eigene Geometrien und Materialien. Die Platzierung berücksichtigt das Bodenprofil und die benachbarte Brut. Die Pflegerin wendet sich einem bestimmten Bruttier zu. Beim Transport folgt das Modell den Mandibeln. [Brutpflege ansehen](Brutpflege.jpg)

Die Browserprüfung vergleicht eine leere Kammer mit gemischter Brut beim Zoomen und Drehen. Für ein einzelnes Ei prüft sie die Zahl, Größe und Position der 3D-Modelle vor, während und nach dem Tragen. Die Vorschau mit 50 Bruttieren bleibt vom echten Spielstand getrennt.

## 4 · Individuelles Verhalten und Erkundung · vorgezogen

Die eigene Kolonie nutzt das [Verhaltensmodell](Verhalten.md). Der Pi verwaltet einzelne Tiere, wechselnde Aufgaben, das Wegenetz, Begegnungen, Transporte und abklingende Duftspuren. Dieselbe Kolonie wurde im Test einen Tag lang in einzelnen Minutenschritten und im Nachlauf verglichen.

Als nächste Verfeinerungen bleiben das gegenseitige Ausweichen an Engstellen, weitere und frei platzierbare Futterquellen, lokales Kammerklima und die Winterruhe. Die Aktivitätsbereiche und Pausen sind Modellannahmen und müssen weiter mit Beobachtungen abgeglichen werden.

## 5 · Wachstum, neue Becken und Grafikleistung · umgesetzt

Die Ansicht wechselt je nach Entfernung die Detailstufe und zeichnet bei ruhender Kamera das Gelände aus einem Farb- und Tiefenspeicher. Die Kolonie ist unabhängig vom Bildausschnitt. Die Auswahl einzelner Arbeiterinnen und die Darstellung der Brut wachsen mit.

Die Heidearena lässt sich an die Wiesenarena ankoppeln. Die Tiere können in beide Richtungen über beide Brücken laufen. Beim Räumen dürfen reservierte Wege enden. Erst danach kann die Verbindung entfernt werden. Jedes Becken hat einen eigenen Feuchtewert. Am Beobachtungsfenster können zwei weitere Kammern entstehen.

[Messwerte, Modellgrenzen und Bedienung](Ausbau.md) · [Übergang zur Heidearena](Heideuebergang.jpg) · [Grabgänge](Grabgaenge.jpg)
