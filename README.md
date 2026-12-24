# Down to the Core

3D-Incremental-/Bergbauspiel: Vom Erdarbeiter mit bloßen Händen bis zum Industriebetrieb, der den Erdkern erreicht.
Technik: **Babylon.js** im Browser, später Desktop-Version für **Steam** (Electron + Steamworks).

**Spielen:** https://juliandinges-ship-it.github.io/down-to-the-core/ (sobald GitHub Pages aktiviert ist)

## Aktueller Stand – Version 0.1 „Grundlage“

Status-Stufen: Geplant → Konzeptionell festgelegt → Programmiert → Technisch getestet → Grafisch getestet → Vom Spieler abgenommen

| Bereich | Status | Anmerkung |
|---|---|---|
| Babylon.js-Grundgerüst, Render-Pipeline (PBR, Kaskadenschatten, SSAO, Bloom, ACES) | Programmiert | nicht im echten Browser getestet |
| 3D-abbaubares Gelände (Voxel-Dichtefeld + Surface Nets, 50 × 50 m, bis −26 m) | Technisch getestet | Logik und Mesh in Node getestet |
| Tunnel, Überhänge, seitliches Graben | Technisch getestet | Logik getestet |
| Triplanare Gelände-Texturen (Gras, Erde, Fels, Lehm) | Programmiert | automatischer Rückfall auf Vertexfarben, falls der Shader nicht kompiliert |
| Prozedurale Landschaft: Tal, Hügel, Berge, See, Bach, Feldwege | Programmiert | Höhenfunktion getestet |
| Vegetation: Laub-/Nadelbäume, Büsche, Felsen, Gras, Wildblumen, Wind an Baumkronen | Programmiert | |
| Wolken, Himmel, Tag-Nacht-Zyklus (20 min), Nebel | Programmiert | |
| Wohnhaus, Minenbedarf (moderner Fachhandel), Rohstoffankauf (Industriehalle mit LKW-Waage) | Programmiert | |
| Third-Person-Schulterkamera, Fadenkreuz = Abbaupunkt, Kamera passt sich in Tunneln an | Programmiert | |
| Spielfigur mit Lauf-, Sprint-, Sprung-, Lande- und Grabeanimation | Programmiert | prozedurale Figur (Platzhalter bis Rig-Modell) |
| 7 Werkzeuge, 3 Transportbehälter, 5 Fähigkeiten, 3 Rohstoffe + Grundgestein | Technisch getestet | Wirtschaftslogik getestet |
| Läden mit Öffnungszeiten (06–22 Uhr), schwankende Preise, Handelsstufe | Technisch getestet | |
| Speichern (automatisch alle 60 s, manuell im Haus/Menü), Welt-Seed, Geländeänderungen | Programmiert | |
| Gesundheit, Fallschaden, Respawn im Haus, Ladung bleibt an der Unfallstelle | Programmiert | |
| Helmlampe unter Tage und nachts | Programmiert | |
| Optionales Tutorial (4 Schritte) | Technisch getestet | |
| Deutsch / Englisch | Technisch getestet | |
| Prozedurale Soundeffekte | Programmiert | |
| Multiplayer | Konzeptionell festgelegt | Befehls-Architektur vorbereitet (`game.dispatch`) |
| Touch-Steuerung | Geplant | |

„Technisch getestet“ heißt: automatisierte Tests der Spiellogik (`node tests/logic.test.js`) und ein Browser-Durchlauf
mit simulierter 3D-Engine (UI, Läden, Menü). Die echte 3D-Darstellung konnte in der Entwicklungsumgebung **nicht**
angezeigt werden – sie muss im Spieltest geprüft werden.

## Steuerung

WASD laufen · Maus umsehen · Shift sprinten · Leertaste springen · C halten ducken · Linke Maustaste graben (gedrückt halten) ·
E interagieren · 1–5 oder Mausrad Inventar · I Plätze tauschen · G Behälter und Werkzeug aufnehmen/abstellen · F Stirnlampe · B Baumodus (R drehen, X aufheben) · F3 FPS · ESC Menü

## Testmodus

Adresse mit `?dev` öffnen: https://juliandinges-ship-it.github.io/down-to-the-core/?dev

| Taste | Wirkung |
|---|---|
| F8 | +1.000.000 € |
| F6 | Uhrzeit +1 Stunde |
| F7 | Unendliche Ausdauer an/aus |

Ohne `?dev` sind die Tasten wirkungslos (normales Spiel).

**F9 (immer, auch ohne `?dev`): Fehlerbericht** – Version, Grafik, FPS, Position, Gebautes, Stromnetze, Störungen und die letzten Fehler. „Kopieren“ oder „Als Datei speichern“ und an Claude schicken. Auch im Menü (ESC) als Knopf.

Alle Tests: `npm test` (bzw. `node tests/run.mjs`).

## Testaufgaben für Version 0.1

1. Spiel starten, umsehen: Wirken Landschaft, Licht, Bäume und Gebäude stimmig? Ruckelt es? (FPS unten rechts)
2. Mit bloßen Händen auf dem Grundstück graben. Passt das Fadenkreuz zum Abbaupunkt? Ist die Grabstelle sichtbar?
3. Erde zum Rohstoffankauf (Weg nach Osten) bringen, mit E verkaufen.
4. Im Minenbedarf Löffel, Kinderschaufel und Eimer kaufen.
5. Ein Loch von 2–3 m graben und seitlich einen Tunnel anlegen. Wie verhält sich die Kamera?
6. Bis in den Lehm (ca. 7–10 m Tiefe) graben – dafür braucht man die Gartenschaufel.
7. Eine Nacht abwarten (Uhrzeit oben rechts): Licht, Lampen, Läden geschlossen?
8. Seite neu laden → „Weiterspielen“: Ist das gegrabene Gelände noch da?

Bitte Screenshots von Fehlermeldungen (rote Box unten links) schicken.

## Projektstruktur

```
index.html            Einstieg (lädt Babylon.js vom CDN)
css/style.css         Oberfläche
src/main.js           Spielschleife, Szene, Verknüpfung aller Systeme
src/core/             Rauschen, Eingabe, Audio
src/world/            Generator (Landschaft, Schichten), Voxel + Mesher, Gelände-Rendering, Gebäude, Natur
src/player/           Figur, Steuerung/Kollision, Kamera
src/game/game.js      Spielzustand + Befehle (multiplayer-fähig aufgebaut)
src/data/catalog.js   Masterkatalog (aktive + geplante Inhalte)
src/render/           Materialien, prozedurale Texturen, Geometrie-Helfer, Werkzeug-Modelle
src/ui/               HUD, Läden, Menüs, Icons, Übersetzungen
docs/                 Architektur, Designsprache, Lizenzen, Asset-Liste
tests/                Logik-Tests (Node)
```

Lokal starten: `python3 -m http.server` im Projektordner, dann http://localhost:8000 öffnen.
