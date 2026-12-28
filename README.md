<img src="custom_components/harmony_3d/brand/icon.png" width="104" alt="HArmony 3D">

# HArmony 3D

Home-Assistant-Integration mit drehbarem 3D-Grundriss und Entitätsdialogen. Die öffentliche Basis enthält zwei fiktive Räume.

## Installation
1. Kopiere custom_components/harmony_3d ins Konfigurationsverzeichnis unter custom_components.
2. Starte Home Assistant neu und füge HArmony 3D unter Einstellungen → Geräte & Dienste hinzu.
3. Für einen eigenen Plan kopiere example.json nach /config/harmony_3d.json. Passe die Räume an und lade die Integration neu.

Jede Etage benötigt mindestens einen Raum. points enthält die Eckpunkte in Zentimetern, x und y die Position der Beschriftung. Trage unter area die Home-Assistant-Bereichs-ID ein. Der Plan ist für angemeldete Benutzer sichtbar. Keine Zugangsdaten eintragen.

Die Git-Freigabeliste in .gitignore schließt neue Dateien standardmäßig aus. Vor Änderungen am Beispiel oder an Programmdateien immer den Diff prüfen. Three.js wird lokal mitgeliefert, siehe frontend/LICENSE.

## 0.6.0
Die Beispielintegration nutzt das gemeinsame Panel mit einem fiktiven Plan. Nur panel.js und three.js werden statisch bereitgestellt. Persönliche Grundrisse gehören in die lokale Konfiguration. Der Ordner frontend ist kein Speicherort für private Daten.

## Installation und Import ab 0.7.0
In HACS unter den benutzerdefinierten Repositories https://github.com/frcarlo/HArmony-3D als Integration hinzufügen, herunterladen und Home Assistant neu starten. Anschließend unter Einstellungen → Geräte & Dienste die Integration HArmony 3D hinzufügen.

Unter Konfigurieren eine JSON-Datei auswählen und bestätigen. Danach das Panel neu laden. Der Import ersetzt das vorherige Modell. Die Daten bleiben im Home-Assistant-Speicher außerhalb des Komponentenordners und haben Vorrang vor harmony_3d.json. Die Originaldatei als Sicherung aufbewahren. Alle angemeldeten Benutzer können das Modell sehen.

Für eigene Pläne example.json als Vorlage nehmen. Die maximale Dateigröße beträgt 1 MB. Erweiterte Modellpakete dürfen nur exakt freigegebene Skriptversionen enthalten. Keine fremden Skripte oder Zugangsdaten einfügen.

## Licht, Sonne und Geräte · 0.8.0
Der Sonnenstand wird aus dem in Home Assistant hinterlegten Standort und der aktuellen Uhrzeit berechnet. Ohne Standort gilt ein Punkt in Mitteldeutschland. Licht, Schatten und Hintergrund folgen der Tageszeit, nachts bleibt ein schwaches Mondlicht. Mit dem Regler unter dem Modell lässt sich eine andere Uhrzeit des heutigen Tages einstellen, „Jetzt“ kehrt zur Live-Zeit zurück. „Schatten“ schaltet die Schattenberechnung ab, etwa auf schwächeren Tablets. Die Einstellung bleibt im Browser gespeichert.

Aktive Geräte erscheinen an den Raumbeschriftungen: eingeschaltete Lampen, laufende Wiedergabe, heizende oder kühlende Thermostate, Lüfter, Schalter, Saugroboter, Bewegung und offene Fenster oder Türen. Eingeschaltete Lampen beleuchten den Raum im Modell in ihrer Farbe und Helligkeit. Etagen mit eingeschaltetem Licht tragen einen Punkt in der Navigation. Die Zuordnung läuft wie bisher über den Home-Assistant-Bereich. Die Position der Lampe im Raum ist angenommen, nicht gemessen.

## Räume öffnen · 0.8.1
Ein Klick oder Tipp auf eine Raumfläche oder Raumbeschriftung öffnet den Raum. Die Kamera fährt hinein und wechselt in die Innenansicht, falls es eine gibt. Räume ohne Innenansicht werden herangezoomt, ein zweiter Klick auf denselben Raum oder „Zurücksetzen“ zeigt wieder die ganze Etage. Ziehen dreht die Ansicht weiterhin, ohne einen Raum zu öffnen. Die Auswahlliste in der Seitenleiste wählt einen Raum nur aus.

## Rollläden und beleuchtete Fenster · 0.9.0

In der Außenansicht leuchten die Fenster bei Dämmerung und nachts, wenn im zugehörigen Raum Licht brennt. Farbe und Helligkeit folgen den Lampen. Ein geschlossener Rollladen verdeckt das Licht vollständig. Mit dem Zeitregler lässt sich der Effekt auch tagsüber prüfen.

Das Panel liest die Öffnung aus Home Assistant. 0 % bedeutet geschlossen, 100 % bedeutet offen. Bei mehreren Rollläden im selben Bereich zeigt das Modell den Mittelwert der bekannten Positionen. Die Geräteliste zeigt jeden Wert einzeln. Ein Symbol am Raumnamen weist auf teilweise oder ganz geschlossene Rollläden hin. Nicht verfügbare Geräte gehen nicht in die Berechnung ein.

Das vorhandene private Modell funktioniert ohne erneuten Import. Die Darstellung nutzt die senkrechten Fenster im Modell. Bei einfachen Grundrissen ohne Fenster bleiben das Raumsymbol und die Geräteliste verfügbar.

## Neue Oberfläche · 0.10.0
Das Modell füllt jetzt den ganzen Bildschirm. Etagen und Grundstück liegen im Dock am unteren Rand, Tageszeit, Draufsicht, Kompass und Zoom in runden Schaltflächen. Neben dem Titel stehen Uhrzeit und Wetter aus Home Assistant. Karten zeigen eingeschaltete Lichter, laufende Wiedergabe und offene Fenster oder Türen im ganzen Haus. Ein Tipp auf eine Karte öffnet den ersten betroffenen Raum.

Die Raumkarte erscheint erst, wenn ein Raum geöffnet wird. Lichter lassen sich dort direkt schalten, ein Tipp auf den Gerätenamen öffnet weiterhin den Dialog von Home Assistant. Nachts wechselt die gesamte Oberfläche in dunkle Farben. Das Mausrad zoomt. Das vorhandene private Modell funktioniert ohne erneuten Import.

## Erdgeschoss im Garten · 0.11.0
Das aufgeschnittene Erdgeschoss steht jetzt auf dem Grundstück, mit Terrasse, Rasen, Zufahrt, Hecken und Bäumen. Bäume, die beim Drehen die Räume verdecken würden, blenden sich aus. Der Rasen endet einige Meter hinter der Terrasse, das vollständige Grundstück zeigt weiterhin der Lageplan. Die Darstellung setzt ein privates Modell mit Grundstück voraus und nutzt die vorhandenen Daten ohne erneuten Import.

## Geräteliste für große Installationen · 0.12.0
Die Raumkarte zeigt zuerst Lichter, Rollläden, Heizung, Medien und Lüfter, danach Fenster, Türen und Präsenz. Übrige Messwerte, Schalter und nicht erreichbare Geräte liegen eingeklappt unter „Weitere“. Diagnose- und Konfigurationswerte sowie einzelne LED-Segmente erscheinen nicht.

Oben auf der Raumkarte stehen Temperatur und Luftfeuchte. Maßgeblich sind die Sensoren, die in Home Assistant beim jeweiligen Bereich hinterlegt sind. Fehlen sie, gilt der Wert des Thermostats.

Lichtgruppen zählen nicht zusätzlich zu ihren Lampen. Der Fensterstatus eines Thermostats und doppelt über Matter eingebundene Geräte entfallen. Schalter und Steckdosen lösen kein Symbol am Raumnamen mehr aus, weil viele davon dauerhaft an sind.

Erweiterte Modellpakete können einem Raum unter extra weitere Bereichs- oder Entitäts-IDs zuordnen. Unter outside in der ersten Etage stehen Bereiche für das Grundstück.

## Räume bearbeiten · 0.13.0
Administratoren finden in der Raumkarte die Schaltfläche „Raum bearbeiten“. Unter „Geräte“ lässt sich der Home-Assistant-Bereich des Raums wählen. Einzelne Geräte können ausgeblendet oder aus anderen Bereichen ergänzt werden. Das ändert nur die Anzeige im Panel, die Bereiche in Home Assistant bleiben unberührt.

Unter „Möbel“ stehen Betten, Sofas, Tische, Schränke, Sanitärobjekte, Pflanzen und Lampen bereit. Ein Tipp stellt das Möbelstück in den Raum. Es lässt sich im Modell ziehen, mit den Pfeiltasten verschieben, drehen und in Breite und Tiefe anpassen. Eine Decken-, Steh- oder Tischlampe kann mit einem Licht des Raums verknüpft werden und leuchtet dann an ihrem Platz in dessen Farbe und Helligkeit. Pro Etage strahlen bis zu acht verknüpfte Lampen in den Raum, weitere leuchten nur selbst.

Änderungen gelten erst nach „Speichern“ und danach für alle Benutzer. Offene Panels zeigen sie nach dem Neuladen. Sie liegen getrennt vom Modell im Home-Assistant-Speicher und bleiben bei einem neuen Import erhalten, solange Etage und Raum gleich heißen. Möbel, die zum importierten Modell gehören, lassen sich ab 0.16.0 ebenfalls ändern.

## Böden und Schatten · 0.17.0
Im privaten Hausmodell zeigen Obergeschoss und Dachboden Holzdielen, das Bad helle Fliesen und der Keller graue Bodenplatten. Die grüne Raummarkierung erscheint nur in der Übersicht.

Weiche Schatten unter den Möbeln folgen den Änderungen im Editor. Über „Sonnenstand“ und „Schatten“ lassen sie sich zusammen mit den Sonnenschatten ausschalten. Bereits ins Modell eingezeichnete Schatten bleiben sichtbar.

## Möbel des Modells ändern, Haushaltsgeräte und Bad · 0.16.0
Unter „Raum bearbeiten“ → „Möbel“ lassen sich jetzt auch die Möbel aus einem erweiterten Modellpaket verschieben, drehen, in der Größe ändern und entfernen. Ein Tipp im Modell wählt sie aus. „Wie im Modell“ macht Änderungen rückgängig, entfernte Stücke stehen unter „Entfernt“ und lassen sich zurückholen. Das importierte Modell selbst bleibt unverändert. Teile, die sich berühren, gelten als ein Stück, eine Küchenzeile bewegt sich deshalb als Ganzes. Was nur in der Innenansicht an der Wand hängt, zum Beispiel Oberschränke des Modells, ist nicht enthalten.

Neu im Katalog sind Spülmaschine, Herd, Kühlschrank, Gefriertruhe, Spüle, Unter- und Oberschrank, Dunstabzug, Mikrowelle, Kaffeemaschine, Trockner und Saugroboter.

Mikrowelle, Kaffeemaschine und Tischlampe stellen sich auf die Arbeitsplatte, den Tisch oder den Schrank unter ihnen, sonst auf den Boden. Neue Stücke weichen vorhandenen aus, auch in der Höhe. Ist kein Platz frei, sagt der Editor das. Ein grüner Rahmen zeigt das ausgewählte Stück.

Nachts bleiben Räume und Fassade auch ohne eingeschaltete Lampen erkennbar. In der Innenansicht rückt das Bild auf dem Handy in den Bereich über der Raumkarte.

Für das Bad gibt es Doppelwaschtisch, Spiegel und Handtuchheizkörper, dazu Fenster. Spiegel, Heizkörper, Fenster, Oberschrank und Dunstabzug hängen an der Wand. Sie erscheinen in der Innenansicht eines Raums und beim Bearbeiten, in der Etagenübersicht nicht, weil die Wände dort niedrig abgeschnitten sind. Ein Fenster aus dem Katalog ist nur Einrichtung, sein Zustand kommt weiterhin aus der Geräteliste.

## Ansicht auf dem Handy · 0.15.0

- Die Kopfzeile beachtet die Statusleiste, die unteren Leisten den Home-Indikator des Geräts.
- Im Hochformat wird ein breites Haus gedreht, damit es den Bildschirm besser ausfüllt.
- Mit zwei Fingern lässt sich das Modell zoomen und verschieben.
- Raumnamen sind kleiner. Fehlt der Platz, wird ein Name ausgeblendet. Der Raum öffnet sich weiterhin durch Tippen auf seine Fläche, und beim Zoomen erscheint der Name wieder.
- Die Etagen heißen in der Leiste EG und OG, damit alle nebeneinander passen. Die Raumkarte nutzt die volle Breite.
- Im Querformat gibt es eine eigene, flache Anordnung.

## Verbrauch · 0.14.0
Räume mit Leistungssensoren zeigen in der Raumkarte den aktuellen Verbrauch. Ein Tipp darauf listet die einzelnen Geräte auf, die größten zuerst. In der Übersicht steht die Summe aller Räume, darunter die beiden Räume mit dem höchsten Wert. „Gemessen“ heißt: Die Zahl umfasst nur Geräte mit eigenem Leistungssensor und einem zugeordneten Raum. Ist im Energie-Dashboard ein Netzzähler mit Leistungswert hinterlegt, erscheint stattdessen der Netzbezug.

Für Geräte aus dem Energie-Dashboard kommt der Verbrauch seit Mitternacht dazu. Unter „Grundstück“ stehen die Tageswerte des Hauses, auch für Gas und Wasser, sofern dort eingerichtet. Diese Werte werden alle fünf Minuten geholt. Unterzähler und die einzelnen Phasen eines Geräts zählen nicht doppelt. Misst sowohl eine Steckdose als auch das Gerät selbst, lässt sich einer der beiden Sensoren unter „Raum bearbeiten“ ausblenden.
