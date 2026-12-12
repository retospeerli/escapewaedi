# Geografie-Escape-Room V1.04 – Wädenswil
Den ZIP-Inhalt mit index.html im Hauptverzeichnis auf GitHub Pages bereitstellen (main, /).
Die Startdatei index.html enthält die Spielmodule, Three.js, STL und GeoJSON. Sie lädt die Kartenbilder aus assets/maps. Für die Weiterentwicklung mit separaten JS-Dateien verwende modular.html. Diese Variante lädt Three.js 0.170.0 und Addons über jsDelivr. Änderungen an den JS-Dateien wirken nur in der modularen Variante.

## Modell
Alle vier Räume zeigen das gleiche Gebiet mit unterschiedlichen Ebenen. Die Geometrie entsteht aus swissALTIRegio in LV95. Das 10-m-Raster wurde auf rund 25 m abgetastet. 324 × 473 Höhenpunkte, Überhöhung Faktor 1,6. waedenswil.stl wurde aus waedi-v102.json erzeugt. Dieses Raster wird bei STL-Ladefehlern verwendet. Das ältere Raster mit 4400 Punkten ist nur im Tutorial eine zusätzliche Reserve. Norden liegt beim Start hinten in Richtung Tür.
- https://retospeerli.github.io/kartenprojektor/stl/relief-heightmap.json
- https://retospeerli.github.io/kartenprojektor/examples/layout.csv
- EPSG 2056, West 2688195.741, Süd 1223420.776, Ost 2696260.006, Nord 1235210.135
- Virtuelles Modell 1.929 × 2.820 m. Maximalhöhe über Tisch rund 34 cm.

## Spiel
Das gesamte Archiv entpacken und den Inhalt mit den Ordnern assets und vendor hochladen.
Persönlicher Spielername mit mindestens sechs Buchstaben. Im Tutorial Taste 3, Klick auf das Relief und ZÜRICHSEE eingeben. Nach dem Durchgang durch die Tür jeweils Level, Namen und Code notieren.

- Klick auf das Relief in Level 1–3 versetzt dich an den Zielpunkt. WASD oder Pfeile bewegen dich. Augenhöhe 17 mm, Radius 2,2 mm und Geschwindigkeit 4 cm/s im virtuellen Raum.
- Im Gelände aufs Relief klicken, um eine Nadel zu setzen oder zu verschieben. R kehrt zum vorherigen Standort zurück. Esc gibt zusätzlich die Maus frei.
- M zeigt die grosse Karte. G blendet die Umgebung der Gemeinde Wädenswil ab. Auch Ziele ausserhalb der Gemeinde bleiben gültig.
- Enter wertet die Nadel aus. Grün zeigt die Lösung, Rot die Nadel, die gestrichelte Linie den kürzesten Abstand. Mit M vergrössern. Nochmals Enter für die nächste Aufgabe oder den Abschluss.
- Jede Runde erfordert alle Antworten. Unter 60 Prozent startet nach Bestätigung eine neue Runde. Es gibt keine zeitgesteuerte Türöffnung.
- Level 1 umfasst Sihl, Meilibach, Reidbach und Aabach. 240 Punkte von 400.
- Level 2 umfasst die drei Ortspunkte Wädenswil, Schönenberg ZH und Hütten. 180 von 300.
- Level 3 umfasst den Hirzelpass, die Hüttner Brugg und die A3. 180 von 300.
- 100 Punkte bei Abstand null, 50 bei 250 m, null ab 500 m. Gewertet wird die ungerundete Punktzahl. Einstellungen in den Dateien level1.js bis level3.js.

## Vektoren und Projektion
Alle GeoJSON-Dateien liegen in EPSG 2056 (E, N in Metern). Die Raster und das Relief teilen die LV95-Grenzen aus layout.csv. Die Modellhöhe beeinflusst die planimetrische Distanz nicht. Die virtuelle Projektion verwendet normalisierte UV-Koordinaten ohne physische Beamer-Verzerrung. Für eine externe Projektion gibt es setCalibration und setProjectorHeight.
In der Suchphase ist nur Ebene 9 aktiv. Die Tasten 1–9 sind für das Tutorial reserviert.
- wasser.geojson aus dem Gewässernetz swissTLM3D der Bundes-Geodaten-API. Alle Linien nach Gewässernummer zusammengeführt und am Relief beschnitten. Das Lösungslayer zeigt auch das Gewässerraster.
- orte.geojson aus swissNAMES3D 2026, amtliche Ortspunkte, Strassenpass und Referenzpunkt der Brücke. Es gelten die Ortspunkte, nicht die gesamte besiedelte Fläche. Die Prüfengine unterstützt auch Polygonflächen mit Löchern.
- verkehr.geojson aus swissTLM3D Strassen. Autobahn und Klassen 6, 8 und 10 m. Für die A3 zählen beide Fahrbahnen innerhalb des Modells. Die Brücke ist ein eigenes Punktziel.
- gemeinde.geojson aus swissBOUNDARIES3D, BFS 293.
- https://api3.geo.admin.ch/rest/services/ech/MapServer/
- https://data.geo.admin.ch/ch.swisstopo.swissnames3d/
- Lokaler Beschleuniger für die Strahlabfragen auf dem STL-Modell mit three-mesh-bvh 0.8.3. Lizenz in vendor/LICENSE.
- Optionale Tests mit Node 24 über node tests.mjs. Für die Website ist Node unnötig.

## Kartendaten
© Bundesamt für Landestopografie swisstopo, https://wms.geo.admin.ch/
Lokale PNG-Ausschnitte mit 1200 × 1754 Pixeln, jeweils identische LV95-Grenzen.
1 Luftbild ch.swisstopo.swissimage
2 Landeskarte ch.swisstopo.swisstlm3d-karte-farbe
3 Gewässer ch.swisstopo.swisstlm3d-gewaessernetz
4 Strassen ch.swisstopo.swisstlm3d-strassen
5 Gemeindegrenzen ch.swisstopo.swissboundaries3d-gemeinde-flaeche.fill
6 Gebäude ch.swisstopo.vec25-gebaeude
7 Namen ch.swisstopo.swissnames3d
8 Wald ch.swisstopo.swisstlm3d-wald
9 Schummerung ch.swisstopo.swissalti3d-reliefschattierung

Die PNG-Ebenen zeigen die WMS-Darstellung einschliesslich kleiner Bäche und Nebenstrassen.
Für gefilterte Vektordaten können die Ebenen 3 und 4 durch passende LV95-GeoJSON-Dateien ersetzt werden.
Die Ausgangsebenen werden in level0.js bis level3.js eingestellt.

Höhendaten © swisstopo, https://data.geo.admin.ch/ch.swisstopo.swissaltiregio/
https://data.geo.admin.ch/ch.swisstopo.swissaltiregio/swissaltiregio_2685-1214/swissaltiregio_2685-1214_2056_5728.xyz.zip
https://data.geo.admin.ch/ch.swisstopo.swissaltiregio/swissaltiregio_2685-1224/swissaltiregio_2685-1224_2056_5728.xyz.zip
https://data.geo.admin.ch/ch.swisstopo.swissaltiregio/swissaltiregio_2685-1234/swissaltiregio_2685-1234_2056_5728.xyz.zip
https://data.geo.admin.ch/ch.swisstopo.swissaltiregio/swissaltiregio_2695-1214/swissaltiregio_2695-1214_2056_5728.xyz.zip
https://data.geo.admin.ch/ch.swisstopo.swissaltiregio/swissaltiregio_2695-1224/swissaltiregio_2695-1224_2056_5728.xyz.zip
https://data.geo.admin.ch/ch.swisstopo.swissaltiregio/swissaltiregio_2695-1234/swissaltiregio_2695-1234_2056_5728.xyz.zip
