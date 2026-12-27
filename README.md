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
