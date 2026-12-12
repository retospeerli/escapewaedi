# Geografie-Escape-Room V1.00
Autor des Lernprojekts – Reto Speerli

Den entpackten Inhalt direkt im Hauptverzeichnis des eigenen Repositorys ablegen.
GitHub Pages unter Settings → Pages → Deploy from a branch → main → / (root).
Lokal mit einem HTTP-Server öffnen, zum Beispiel mit python -m http.server 8000.
Three.js 0.170.0 und Addons werden von jsDelivr geladen. Keine Verbindung zu anderen Spiel-Repositories erforderlich.

## Probelauf
Spielername mit mindestens sechs Buchstaben eingeben. Mit WASD oder Pfeiltasten gehen.
Mit der Maus zielen, mit Esc freigeben. Im Tutorial Taste 3 drücken, auf das Relief klicken und DELTA eingeben.
Seitlich am Tisch vorbeigehen und durch die Tür laufen. Den persönlichen Code mit Level und Namen notieren.
In den drei Testräumen startet die Türöffnung vier Sekunden nach dem Laden.
Die Zifferntasten 1 bis 9 über den Buchstaben schalten die Ebenen auch nach der Öffnung um.
1 Gelände, 2 Höhenlinien, 3 Gewässer, 4 Strassen, 5 Grenzen, 6 Siedlungen, 7 Namen, 8 Wald, 9 Gitternetz.

## Eigene Karten
Alle vier Räume verwenden dasselbe fiktive Übungstal. Die LV95-Grenzen sind Testwerte.
In level1.js bis level3.js je Raum example auf false setzen, layout und sources ändern.
Beispiel für die Felder in buildMapRoom, mit eigenen Dateien im jeweiligen Ordner

    example: false,
    layout: './assets/maps/layout.csv',
    sources: ['./assets/reliefs/gebiet.glb','./assets/reliefs/gebiet.stl','./assets/reliefs/relief-heightmap.json'],
    maps: {1:'./assets/maps/luftbild.jpg',2:'./assets/maps/karte.png',4:'./assets/maps/strassen.geojson'},

Alle Quellen müssen denselben nordorientierten Ausschnitt zeigen. Nur eine vollständige STL pro Gebiet.
Höhenraster im Format grossrelief-heightmap-v1. GLB mit Y oben, STL mit Z oben.
Raster als PNG/JPG oder vollständige WMS-GetMap-URL mit CORS-Freigabe.
GeoJSON in LV95 für die kuratierten Gewässer des Kartenprojektors v5.10 und swissTLM3D-Strassen ab 6 m.
Bei eigenen Tutorialkarten muss das Lösungswort auf der Gewässerkarte zu finden sein.
Die Kalibrierung per setCalibration (normierte Eckpunkte NW, NO, SO, SW mit x und y)
und setProjectorHeight (virtuelle Meter) ist optional und standardmässig ausgeschaltet.
Die virtuelle Karte ist direkt auf das Relief gelegt. Keine physische Beamer-Kalibrierung getestet.
Die Testtüren werden über PLACEHOLDER gesteuert. Für echte Rätsel in den Levelmodulen die
eigene Lösungsprüfung einbauen und nach Erfolg engine.completeLevel() aufrufen.
