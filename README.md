# Geografie-Escape-Room V1.16 – Wädenswil
Den ZIP-Inhalt mit index.html im Hauptverzeichnis auf GitHub Pages bereitstellen (main, /).
Die Startdatei index.html enthält die Spielmodule, Three.js, STL und GeoJSON. Alle benötigten Kartenbilder sind als WebP oder PNG direkt eingebettet. Die PNGs im assets-Ordner dienen als Reserve und der modularen Version. Die Wandseiten und der optionale WMS-Abruf benötigen Internet. Für die Weiterentwicklung mit separaten JS-Dateien verwende modular.html. Diese Variante lädt Three.js 0.170.0 und Addons über jsDelivr. Änderungen an den JS-Dateien wirken nur in der modularen Variante.

## Modell
Räume 1 bis 4 zeigen dasselbe Gebiet mit unterschiedlichen Ebenen. Die Geometrie entsteht aus swissALTIRegio in LV95. Das 10-m-Raster wurde auf rund 25 m abgetastet. 324 × 473 Höhenpunkte, Überhöhung Faktor 1,6. waedenswil.stl wurde aus waedi-v102.json erzeugt. Dieses Raster wird bei STL-Ladefehlern verwendet. Das ältere Raster mit 4400 Punkten ist nur im Tutorial eine zusätzliche Reserve. Norden liegt beim Start hinten in Richtung Tür.
- https://retospeerli.github.io/kartenprojektor/stl/relief-heightmap.json
- https://retospeerli.github.io/kartenprojektor/examples/layout.csv
- EPSG 2056, West 2688195.741, Süd 1223420.776, Ost 2696260.006, Nord 1235210.135
- Virtuelles Modell 1.929 × 2.820 m. Maximalhöhe über Tisch rund 34 cm.

## Spiel
Das gesamte Archiv entpacken und den Inhalt mit den Ordnern assets und vendor hochladen.
Wähle einen Spielernamen mit mindestens sechs Buchstaben. Nach jedem Raum den Namen, die Levelnummer und den Code notieren.

- Tutorial · Gehe mit WASD oder den Pfeiltasten und sieh dich mit der Maus um. Klicke mit der rechten Maustaste aufs Relief, gehe ein paar Schritte und springe mit der Leertaste zurück. Probiere die zehn Schalter am Tischrand aus. Die Schummerung bleibt aktiv. Versetze die falsch platzierte Wädenswil-Tafel und setze zwei weitere Tafeln. Links findest du Gewässer und Wälder, rechts Orte und Verkehr, hinten Gemeinden.
- Drücke den Buzzer im Tutorial einmal. Ab 250 Punkten erscheint «Super!», ab 150 «Gut!» und darunter «Da musst du noch üben.» Jede Punktzahl schaltet das blinkende Fragezeichen rechts neben der Tür frei. Klicke darauf, antworte mit Zürichsee oder Zuerichsee und gehe durch die Tür zum nächsten Code.
- In den Themenräumen an der linken Wand stehen die Schilder. Gehe mit WASD oder den Pfeiltasten hin und klicke das gewünschte Schild an. Der Name erscheint unten auf dem Bildschirm. Mit einem zweiten Schild wechselst du die Auswahl.
- Setze das Schild per Linksklick auf das Relief. Rechtsklick aufs Relief bringt dich an den anvisierten Punkt. Leertaste bringt dich an deinen bisherigen Platz im Raum zurück. Auch im Zwergenmodus und in der grossen Karte ein Schild erneut anklicken, um es zu versetzen. Q legt das gewählte Schild zurück auf seinen Tisch.
- M öffnet die grosse Karte. Dort kannst du das mitgenommene Schild ebenfalls setzen. Zum Korrigieren auf ein gesetztes Schild oder seine Nummer klicken und es nochmals setzen. Die Ebenen lassen sich nur am Tisch ändern.
- Am rechten Tisch stehen pro Thema drei Joker. Nach dem Platzieren den Namen genau eingeben und mit Enter bestätigen. Esc bricht die Eingabe ab. Jeder Joker braucht einen anderen Namen. Gross- und Kleinschreibung, Umlaute und Zeichen zählen. Unbekannte Namen ergeben null Punkte. Als Hilfe erscheint der nächstgelegene gespeicherte Name. Die Liste steht in Joker-Namen.txt.
- In den Themenräumen klickst du zum Prüfen auf den roten Buzzer rechts neben dem Tisch. Nach einem Druck siehst du Punkte, Prozent und die DBK-Note. Die Tür öffnet sich ab 60 % automatisch, sobald die letzte Runde des Raums bestanden ist. Gehe hindurch und notiere den Code für den nächsten Raum. Bei weniger als 60 % startet der Buzzer einen neuen Versuch. Die Lösungskontrolle ist freiwillig. Der Hinweis verschwindet nach drei Sekunden oder bei der nächsten Eingabe. Bei offener Tür funktionieren die Bewegungstasten auch mit freigegebener Maus. Der Buzzer zeigt jeweils den nächsten Schritt. In der Wappenrunde erscheint nach jeder Zuordnung automatisch das nächste freie Wappen.
- Bis einschliesslich 50 m gibt es 100 Punkte. Von 50 bis 150 m sinkt die Punktzahl um einen Punkt pro Meter, ab 150 m gibt es null. Bei Orten zählt die Entfernung zum Rand des unsichtbaren Zielgebiets. Für alle Themenrunden gilt die DBK-Formel 1 + 5 × erreichte Punkte / mögliche Punkte. Die Anzeige rundet auf eine Dezimalstelle. Über das Bestehen entscheidet der ungerundete Anteil ab 60 Prozent. Jede gesetzte Tafel zählt maximal 100 Punkte. Ungenutzte Joker zählen nicht. Die Auflösung bleibt auf dem Relief. Nach dem Anklicken und bei über 50 m Abweichung zeigt eine gestrichelte Linie mit Meterangabe den Weg zur Lösung. Klicke ein Schild an, um seine Lösung hervorzuheben. M zeigt die vergrösserte Karte.
- 1 Gewässer · 13 Pflichtschilder und drei freiwillige Joker. Das ganze Gewässer zählt. Für die beiden gleichnamigen Sagenbäche werden beide Verläufe akzeptiert.
- 2 Wälder · 15 benannte Tafeln zur Wahl und drei Joker. Ab sieben gesetzten Tafeln ist die gemeinsame Prüfung möglich. Bei sieben gesetzten Tafeln reichen 420 von 700 Punkten. Bei acht sind es 480 von 800. Alle vorgegebenen Namen bleiben für Joker gesperrt, auch als Variante mit -wald oder -holz.
- 3 Ortschaften und Flurnamen · 15 Schilder. Siedlungen haben einen Randzuschlag von 120 m. Die übrigen Radien von 180 bis 850 m sind didaktische Einstellungen in assets/maps/quiz3.json.
- 4 Verkehrswege · 11 Schilder. Bahnlinien sind rot mit weissen Strichen. Die A3 ist orange, die Steinacherstrasse gelb, die Seestrasse und die Zugerstrasse sind hellrot. Weisse Schilder gehören zu dunkelgrauen Linien. Die Bahnstrecken sind anhand des Gleisverlaufs aus dem Netz ausgewählt. Auch Strassenabschnitte unter 6 m können für die namentlich gefragten Strassen zählen.
- 5 Gemeinden · zuerst zehn Namen, nach Bestehen mit dem Buzzer die zehn Wappen in zufälliger Reihenfolge starten. Beide Runden werden separat bewertet. Wähle das richtige vorgesteckte Schild aus. Ein bereits belegtes Schild tauscht seine Zuordnung mit der aktuellen Antwort. Der zweite Check folgt nach der letzten Zuordnung. Die sechs Landnachbarn sind Horgen, Richterswil, Menzingen, Oberägeri, Feusisberg und Wollerau. Meilen, Uetikon am See, Männedorf und Stäfa werden als gegenüberliegendes Ufer geführt. Die Gemeindegrenzen enden am Zürichsee.
- Die bisherigen Zugangscodes folgen den Themen. Die beiden neuen Räume haben eigene Codes.

## Datenstand
Die JSON-Dateien quiz1, quiz2, quiz3, quiz4 und quiz5 enthalten die Prüfgeometrien in LV95. Grundlage sind die bestehenden Daten und Auszüge von swisstopo aus swissTLM3D, swissNAMES3D und swissBOUNDARIES3D (2026). Gulmenbach und Zopfbach stammen vom Kanton Zürich, OGD 45.1, https://maps.zh.ch/wfs/OGDZHWFS . Die Bezeichnung Reidbachweiher wurde dem unbenannten Weiher am Reidbach beim Campus zugeordnet. Die Bezeichnung Höhronen wird als grosszügig gewerteter Geländepunkt verwendet.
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

Luftbild und Landeskarte wechseln sich als Hintergrund ab. Acht PNGs aus Grossrelief-heute wurden auf 1401 × 2048 Pixel verkleinert. Drei grosse Ortsnamen ergänzen Ebene 7. Die exportierte Gewässerkarte war vollständig transparent. Deshalb nutzt das Tutorial assets/maps/3.png für Gewässer und assets/maps/nord.png für die Schummerung. Das Kombinationsbild zeigt bereits enthaltene Ebenen. Das Tutorial verwendet wie Raum 5 das erweiterte Nordrelief. Der zusätzliche Nordstreifen zeigt Schummerung, See und Gemeindegrenzen. Die älteren Rasterebenen enden an ihrer ursprünglichen Nordgrenze. Die Kalibrierung für den physischen Projektor liegt zur Referenz bei und wird auf dem virtuellen Tisch nicht angewendet.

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

## Joker-Daten
Die Dateien assets/maps/joker1.json bis joker5.json ergänzen die jeweiligen Pflichtziele. Die Namen stammen aus swissNAMES3D (© swisstopo), den Gewässerdaten des Kantons Zürich, den Verkehrsachsen des Projekts und swissBOUNDARIES3D. Bei identischen Namen gilt die Geometrie aus dem Pflichtquiz. Nicht alle lokalen Bezeichnungen sind erfasst.

Die 15 Wahltafeln und 35 Zusatzgebiete verwenden angenäherte Waldflächen. Grundlage sind die Waldpixel der Ebene 9, zusammenhängende Waldstücke, Flurnamen und Suchpunkte von geo.admin.ch. Auholz bezeichnet den Wald auf der Halbinsel Au. Hüttner Egg ist auf den Wald oberhalb Hütten innerhalb der Wädenswiler Grenze beschränkt. Die Flächen sind keine amtlichen Waldgrenzen. Ein bekannter Flurname kann mit -holz und -wald ergänzt werden. Exakte Namen verschiedener Gebiete haben Vorrang.

Für Joker sind alle Pflichtbegriffe des Raums reserviert. Bei mehrmals eingegebenen Zusatznamen wird nur der zuerst beschriftete Joker normal bewertet. Versetzen ohne Namensänderung behält die Reihenfolge bei. Doppelte und falsch geschriebene Namen ergeben beim gemeinsamen Check null Punkte und zählen zur maximalen Punktzahl.

Die Tafel und ihre Kartenauswahl zeigen nach der Abgabe bis 50 m sattes Grün. Die Farbe geht über Hellgrün bei 75 m und Gelb bei 100 m in Orange bei 150 m über. Erst über 150 m erscheint Rot. Ungültige Joker und falsch zugeordnete Wappen bleiben rot.

## Bonusflug nach Level 5

Nach der letzten Tür ist der Escape-Room geschafft. Auf dem Abschlussbildschirm startet freiwillig ein Segelflug vom Höhronen über Wädenswil zum Zürichsee. Die 12 Ringe sind ein Spielparcours über dem vorhandenen nord.json-Höhenraster und dem Luftbild von swisstopo. Die Flughöhe folgt automatisch einer vorgegebenen Kurve. Ein Flug dauert bei normaler Geschwindigkeit rund 55 Sekunden.

- Mit A und D oder den Pfeiltasten links und rechts steuern. W oder Pfeil hoch beschleunigt, S oder Pfeil runter bremst. Auf einem Touchscreen die gewünschte Bildschirmhälfte gedrückt halten.
- Jeder durchflogene Ring gibt je nach Abstand von der Mitte 50 bis 100 Punkte. Ein verpasster Ring beendet den Flug nicht. Maximal 1200 Punkte.
- Ab vier Treffern gibt es Bronze, ab sieben Silber und ab zehn Gold. Alle anderen erhalten ein Flugabzeichen.
- Der Rekord wird pro Spielername auf diesem Browser gespeichert, sofern lokaler Speicher verfügbar ist. Die Schulnote bleibt unverändert.
- Esc pausiert. Zurück führt jederzeit zum Abschlussbildschirm. Der Flug kann beliebig wiederholt werden.

## Änderungsübersicht

- V1.15 · Nach der letzten Tür erscheint die Abschlussfrage mit dem vergrösserbaren Bild zielbild.jpg. Die Kinder geben ihre Antwort der Lehrperson oder im LMS ab. Das Spiel übermittelt und bewertet diese Antwort nicht. Der Bonusflug ist unabhängig davon verfügbar. Das Foto ist auch direkt in index.html enthalten.
- V1.14 · Freiwilliger Segelflug über Wädenswil nach Abschluss der fünf Räume.

## V1.16 · Relief und SWISSIMAGE

Die Taste SWISSIMAGE vorne rechts schaltet unabhängig von den Quiz-Ebenen auf das reine Luftbild und zurück. Die Kartenwahl bleibt erhalten. Die alte Taste 1 bleibt für kombinierte Ebenen erhalten. Quelle © swisstopo. Optional die folgende Datei als assets/maps/nord-ortho.jpg ablegen, auch bei der gebündelten index.html. Ohne diese Datei wird die URL beim ersten Umschalten angefragt. Bei Ausfall bleibt im Nordstreifen die Schummerung über dem älteren Luftbildausschnitt sichtbar.

https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2688195.741,1223420.776,2696260.006,1237300&WIDTH=2048&HEIGHT=3525&FORMAT=image/jpeg

ProjectorEngine.getElevationAtLV95(E,N) ergibt nach buildSurface() lokales Y in Tischmetern einschliesslich Wald, ausserhalb null. Die Geländedreiecke werden direkt über den gemeinsamen BVH geschnitten. Der Nordraster wird bilinear auf 646 × 1112 Segmente unterteilt. Die 20 m hohen Kronen folgen den Polygonen von quiz2 und joker2 mit einer ca. 10 m breiten Filterzone. Die wirksame Kantenschärfe ist durch den Punktabstand begrenzt. Die Gebäude sind symbolische Instanzen innerhalb der fünf Ortsflächen aus quiz3. Sie bilden keine einzelnen amtlichen Gebäude ab. Die Höhenüberhöhung beträgt wie beim Gelände 1,6. Das vollständige STL bleibt erhalten.
