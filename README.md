# Geografie-Escape-Room V1.13 – Wädenswil
Den ZIP-Inhalt mit index.html im Hauptverzeichnis auf GitHub Pages bereitstellen (main, /).
Die Startdatei index.html enthält die Spielmodule, Three.js, STL und GeoJSON. Alle benötigten Kartenbilder sind als WebP oder PNG direkt eingebettet. Die PNGs im assets-Ordner dienen als Reserve und der modularen Version. Nur die interaktiven Wandseiten benötigen weiterhin Internet. Für die Weiterentwicklung mit separaten JS-Dateien verwende modular.html. Diese Variante lädt Three.js 0.170.0 und Addons über jsDelivr. Änderungen an den JS-Dateien wirken nur in der modularen Variante.

## Modell
Tutorial und Räume 1 bis 4 zeigen dasselbe Gebiet mit unterschiedlichen Ebenen. Die Geometrie entsteht aus swissALTIRegio in LV95. Das 10-m-Raster wurde auf rund 25 m abgetastet. 324 × 473 Höhenpunkte, Überhöhung Faktor 1,6. waedenswil.stl wurde aus waedi-v102.json erzeugt. Dieses Raster wird bei STL-Ladefehlern verwendet. Das ältere Raster mit 4400 Punkten ist nur im Tutorial eine zusätzliche Reserve. Norden liegt beim Start hinten in Richtung Tür.
- https://retospeerli.github.io/kartenprojektor/stl/relief-heightmap.json
- https://retospeerli.github.io/kartenprojektor/examples/layout.csv
- EPSG 2056, West 2688195.741, Süd 1223420.776, Ost 2696260.006, Nord 1235210.135
- Virtuelles Modell 1.929 × 2.820 m. Maximalhöhe über Tisch rund 34 cm.

## Spiel
Das gesamte Archiv entpacken und den Inhalt mit den Ordnern assets und vendor hochladen.
Persönlicher Spielername mit mindestens sechs Buchstaben. Im Tutorial mit M oder per Klick auf das Relief die Kartenübersicht öffnen. Alle zehn Ebenen in beliebiger Reihenfolge ausprobieren. Häkchen zeigen den Fortschritt. Mit «Ebenen kombinieren» mehrere Karten gleichzeitig betrachten. Nach 10/10 die Türfrage öffnen und ZÜRICHSEE oder ZUERICHSEE eingeben. Nach dem Durchgang durch die Tür jeweils Level, Namen und Code notieren.

- Ein Klick auf das Relief setzt oder versetzt das aktuelle Namensschild. Mit T betrittst du das Gelände am anvisierten Punkt. WASD oder Pfeile bewegen dich. Augenhöhe 17 mm, Radius 2,2 mm und Geschwindigkeit 4 cm/s im virtuellen Raum.
- Im Gelände aufs Relief klicken, um ein Schild zu setzen oder zu verschieben. R kehrt zum vorherigen Standort zurück. Esc gibt zusätzlich die Maus frei.
- M öffnet die grosse Karte. In den Quizräumen setzt oder verschiebst du das Schild auch direkt mit einem Klick auf diese Karte. H wechselt zwischen Lernkarte, Luftbild und Profi-Ansicht. G schaltet «Nur Wädenswil» am Tisch oder in der Karte ein und aus. Die Ansicht startet in jedem Raum mit der ganzen Karte. Die violette Linie zeigt die Gemeindegrenze. In der Gemeindeansicht bleibt der Zürichsee ausserhalb der Gemeinde blau. Die Aufgaben und die Wertung bleiben gleich. Für Ziele ausserhalb der Gemeinde mit G wieder die ganze Karte einblenden. Auch Ziele ausserhalb der Gemeinde bleiben gültig.
- Enter geht zum nächsten Schild. Die Zahlen auf der Karte öffnen frühere Antworten zum Korrigieren. Sobald alle Schilder stehen, löst Enter die gemeinsame Prüfung aus. Vorher gibt es keine Punkte oder Lösungshinweise. Danach zeigt die Zahlenauswahl die einzelnen Ergebnisse.
- Weniger als 20 m Abstand zählen voll. Ab 20 m sinkt der Wert bis auf null bei 500 m. Zum Bestehen sind 60 Prozent pro Durchgang nötig. Toleranzen für Ortsflächen und Flurnamen werden vor der Distanzwertung abgezogen und nicht eingezeichnet.
- 1 Gewässer · 13 Schilder. Das ganze Gewässer zählt. Für die beiden gleichnamigen Sagenbäche werden beide Verläufe akzeptiert.
- 2 Wälder · freie Erkundung, bis die Fragen vorliegen. Enter entriegelt die Tür.
- 3 Ortschaften und Flurnamen · 15 Schilder. Siedlungen haben einen Randzuschlag von 120 m. Die übrigen Radien von 180 bis 850 m sind didaktische Einstellungen in assets/maps/quiz3.json.
- 4 Verkehrswege · 11 Schilder. Die Bahnstrecken sind anhand des Gleisverlaufs aus dem Netz ausgewählt. Auch Strassenabschnitte unter 6 m können für die namentlich gefragten Strassen zählen.
- 5 Gemeinden · zuerst zehn Namen, nach Bestehen zehn Wappen in zufälliger Reihenfolge. Wähle das richtige vorgesteckte Schild aus. Ein bereits belegtes Schild tauscht seine Zuordnung mit der aktuellen Antwort. Der zweite Check folgt nach der letzten Zuordnung. Die sechs Landnachbarn sind Horgen, Richterswil, Menzingen, Oberägeri, Feusisberg und Wollerau. Meilen, Uetikon am See, Männedorf und Stäfa werden als gegenüberliegendes Ufer geführt. Die Gemeindegrenzen enden am Zürichsee.
- Die bisherigen Zugangscodes folgen den Themen. Die beiden neuen Räume haben eigene Codes.

## Datenstand
Die JSON-Dateien quiz1, quiz3, quiz4 und quiz5 enthalten die Prüfgeometrien in LV95. Grundlage sind die bestehenden Daten und Auszüge von swisstopo aus swissTLM3D, swissNAMES3D und swissBOUNDARIES3D (2026). Gulmenbach und Zopfbach stammen vom Kanton Zürich, OGD 45.1, https://maps.zh.ch/wfs/OGDZHWFS . Die Bezeichnung Reidbachweiher wurde dem unbenannten Weiher am Reidbach beim Campus zugeordnet. Die Bezeichnung Höhronen wird als grosszügig gewerteter Geländepunkt verwendet.
Für Raum 5 wird das Höhenraster mit 27 swissALTI3D-Kacheln bis N 1237300 erweitert. Die Schummerung im Norden stammt von https://wms.geo.admin.ch/ . Die Wappen sind aus den in assets/wappen/Quellen.txt einzeln verlinkten Wikimedia-Commons-Dateien als PNG gerendert. Das Originalrelief der anderen Räume bleibt erhalten.
- wasser.geojson aus dem Gewässernetz swissTLM3D der Bundes-Geodaten-API. Alle Linien nach Gewässernummer zusammengeführt und am Relief beschnitten. Das Lösungslayer zeigt auch das Gewässerraster.
- orte.geojson aus swissNAMES3D 2026, Ortsflächen aus swissNAMES3D_PLY (Objektart Ort), Strassenpass und Referenzpunkt der Brücke. In der gesamten Ortsfläche gelten 100 Punkte. Ausserhalb gilt die kürzeste Distanz zum Rand. Die politische Gemeindegrenze dient nur der Orientierung. Die Prüfengine unterstützt auch Polygonflächen mit Löchern.
- verkehr.geojson aus swissTLM3D Strassen. Autobahn und Klassen 6, 8 und 10 m. Für die A3 zählen beide Fahrbahnen innerhalb des Modells. Die Brücke ist ein eigenes Punktziel.
- gemeinde.geojson aus swissBOUNDARIES3D, BFS 293.
- https://api3.geo.admin.ch/rest/services/ech/MapServer/
- https://data.geo.admin.ch/ch.swisstopo.swissnames3d/
- Lokaler Beschleuniger für die Strahlabfragen auf dem STL-Modell mit three-mesh-bvh 0.8.3. Lizenz in vendor/LICENSE.
- Optionale Tests mit Node 24 über node tests.mjs. Für die Website ist Node unnötig.

## Karten im Tutorial

1 Luftbild · 2 Landeskarte · 3 Gewässer · 4 Verkehrswege · 5 Gemeindegrenzen · 6 Siedlungsflächen · 7 Ortschaften · 8 Bauten · 9 Wald · 0 Schummerung

Luftbild und Landeskarte wechseln sich als Hintergrund ab. Acht PNGs aus Grossrelief-heute wurden auf 1401 × 2048 Pixel verkleinert. Drei grosse Ortsnamen ergänzen Ebene 7. Die exportierte Gewässerkarte war vollständig transparent. Deshalb nutzt das Tutorial assets/maps/3.png für Gewässer und assets/maps/9.png für die Schummerung. Das Kombinationsbild zeigt bereits enthaltene Ebenen. Die LV95-Ausschnitte stimmen überein. Die Kalibrierung für den physischen Projektor liegt zur Referenz bei und wird auf dem virtuellen Tisch nicht angewendet.

## Ursprüngliche Rasterdateien (assets/maps)
© Bundesamt für Landestopografie swisstopo, https://wms.geo.admin.ch/
Lokale PNG-Ausschnitte mit 1200 × 1754 Pixeln, jeweils identische LV95-Grenzen.
1 Luftbild ch.swisstopo.swissimage
2 Landeskarte ch.swisstopo.swisstlm3d-karte-farbe
3 Gewässer aus Grossrelief-heute (5).png, weisser Hintergrund transparent gesetzt
4 Strassen ch.swisstopo.swisstlm3d-strassen
5 Gemeindegrenzen ch.swisstopo.swissboundaries3d-gemeinde-flaeche.fill
6 Gebäude ch.swisstopo.vec25-gebaeude
7 Namen ch.swisstopo.swissnames3d
8 Wald ch.swisstopo.swisstlm3d-wald
9 Schummerung ch.swisstopo.swissalti3d-reliefschattierung

Die PNG-Ebenen zeigen die WMS-Darstellung einschliesslich kleiner Bäche und Nebenstrassen.
Für gefilterte Vektordaten können die Ebenen 3 und 4 durch passende LV95-GeoJSON-Dateien ersetzt werden.
Die Ausgangsebenen werden in level0.js bis level5.js eingestellt.

Höhendaten © swisstopo, https://data.geo.admin.ch/ch.swisstopo.swissaltiregio/
https://data.geo.admin.ch/ch.swisstopo.swissaltiregio/swissaltiregio_2685-1214/swissaltiregio_2685-1214_2056_5728.xyz.zip
https://data.geo.admin.ch/ch.swisstopo.swissaltiregio/swissaltiregio_2685-1224/swissaltiregio_2685-1224_2056_5728.xyz.zip
https://data.geo.admin.ch/ch.swisstopo.swissaltiregio/swissaltiregio_2685-1234/swissaltiregio_2685-1234_2056_5728.xyz.zip
https://data.geo.admin.ch/ch.swisstopo.swissaltiregio/swissaltiregio_2695-1214/swissaltiregio_2695-1214_2056_5728.xyz.zip
https://data.geo.admin.ch/ch.swisstopo.swissaltiregio/swissaltiregio_2695-1224/swissaltiregio_2695-1224_2056_5728.xyz.zip
https://data.geo.admin.ch/ch.swisstopo.swissaltiregio/swissaltiregio_2695-1234/swissaltiregio_2695-1234_2056_5728.xyz.zip

## Gemeindeansicht
Die acht zugeschnittenen Karten stammen aus Grossrelief-heute-Waedenswil.zip. Das Gewässerbild des Exports ist leer. Ebene 3 nutzt deshalb die separat gelieferte Gewässer-PNG. Die Vektoren dienen der Bewertung und der Auflösung. see.png enthält die zusammenhängende Zürichseefläche aus assets/maps/3.png.

## Interaktive Wandkarte
In allen sechs Räumen (0–5) links neben der Tür anklicken oder K drücken. Die Vorschau nutzt die lokale Landeskarte. Beim Näherkommen lädt der Online-Viewer. Vollansicht lädt den ursprünglichen Link mit allen Werkzeugen. Beim Wechsel zwischen den Ansichten wird der Ausschnitt zurückgesetzt. Zurück ins Labor erhält den Kartenstand im aktuellen Raum. Bei gesperrter Einbettung den Link zum neuen Tab nutzen. Internet erforderlich.

## ThingLink-Panorama
Rechts neben der Tür anklicken oder P drücken. Die Luftbildvorschau wechselt beim Näherkommen zum interaktiven Panorama. Der Rahmen passt sich per CSS an die Fenstergrösse an. Zurück ins Labor schliesst die Grossansicht. Beide Wandbildschirme benötigen Internet für die interaktiven Inhalte.
