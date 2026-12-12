# Geografie-Escape-Room V1.02 – Wädenswil
Den ZIP-Inhalt mit index.html im Hauptverzeichnis auf GitHub Pages bereitstellen (main, /).
Three.js 0.170.0 und Addons werden über jsDelivr geladen. Sämtliche Geodaten sind lokal enthalten.

## Modell
Alle vier Räume zeigen das gleiche Gebiet mit unterschiedlichen Ebenen. Die Geometrie entsteht aus swissALTIRegio in LV95. Das 10-m-Raster wurde auf rund 25 m abgetastet. 324 × 473 Höhenpunkte, Überhöhung Faktor 1,6. Das ältere Raster mit 4400 Punkten ist als Ersatz enthalten. Norden liegt beim Start hinten in Richtung Tür.
- https://retospeerli.github.io/kartenprojektor/stl/relief-heightmap.json
- https://retospeerli.github.io/kartenprojektor/examples/layout.csv
- EPSG 2056, West 2688195.741, Süd 1223420.776, Ost 2696260.006, Nord 1235210.135
- Virtuelles Modell 1.929 × 2.820 m. Maximalhöhe über Tisch rund 34 cm.

## Steuerung
Spielername aus mindestens sechs Buchstaben. Maus und WASD oder Pfeiltasten, Linksklick aufs Modell, Esc für Mausfreigabe.
M schaltet die grosse Kartenansicht um. 1 und 2 ersetzen einander. Alle übrigen Ebenen lassen sich kombinieren.
Tutorial – Taste 3, Relief anklicken und ZÜRICHSEE oder ZUERICHSEE eingeben.
Gehe am Tisch vorbei und durch die Tür. Notiere Level, Name und Zugangscode. Die drei Testtüren öffnen vier Sekunden nach dem Laden automatisch.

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
