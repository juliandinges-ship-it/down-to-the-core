# Down to the Core

3D-Incremental-/Bergbauspiel: Du beginnst mit bloßen Händen und einer alten Blechdose auf deinem Grundstück und gräbst dich bis zum Inneren Erdkern in 3.000 m Tiefe – erst mit der Schaufel, später mit Loren, Förderbändern, Schaufelradbagger und Tunnelbohrmaschine.

Technik: **Babylon.js** im Browser, ohne Build-Schritt. Geplant ist eine Desktop-Version für **Steam** (Electron + Steamworks).

**Spielen:** https://juliandinges-ship-it.github.io/down-to-the-core/

**Stand:** 0.5.369 (02.01.2027), in Entwicklung. Das Spiel ist von Anfang bis Ende spielbar. Alle Änderungen stehen im [CHANGELOG](CHANGELOG.md).

## Was drin ist

| Bereich | Inhalt |
|---|---|
| Graben | Frei abbaubares Gelände mit Tunneln und Überhängen, 12 Regionen vom Oberboden bis zum Inneren Erdkern, Gesteine, Erze und Edelsteine, Funde im Boden |
| Werkzeuge | 14 Werkzeuge vom Löffel bis zum thermischen Kernbohrer; die Elektrowerkzeuge brauchen Strom |
| Transport | Eimer, drei Schubkarren, Lore, Gleise mit Steigung und Weichen, Grubenlok, Förder- und Steilbänder, Becherwerk, Eimerzug, Kran, Aufzug |
| Verarbeitung | Sieb, Steinbrecher, Sortieranlagen, drei Schmelzöfen, Silo |
| Großmaschinen | Tunnelbagger, Schaufelradbagger SR 45 und SR 100, Tunnelbohrmaschine |
| Strom | Generator, Windrad, Solar, Erdwärme, zwei Speicher, Masten und Verteiler |
| Gefahren | Wasser, Gas und Hitze in der Tiefe; dagegen helfen Pumpe, Lüfter und Schutzkleidung |
| Fortschritt | Aufgaben, Skilltree mit 17 Skills, Nachtaufträge, Großaufträge, Erfolge, Neustart-Bonus mit vier freiwilligen Bedingungen |
| Tablet (Tab) | Bauen mit 39 Teilen in sieben Gruppen, Aufgaben, Skills, Betrieb, Aufträge, Strom; Anrufe von Hanne vom Minenbedarf (bisher nur als Text) |
| Welt | Tag und Nacht, Wetter, Laden (06–24 Uhr) und Rohstoffankauf (rund um die Uhr) zum Betreten |
| Bedienung | Ich-Perspektive oder Schulterkamera, Tastatur und Maus oder Controller, Tasten frei belegbar, Deutsch und Englisch, vier Grafikstufen |
| Spielstände | Drei Plätze im Browser, automatisches Speichern alle 2 Minuten, Sicherung je Platz, Export und Import als Datei |

**Noch offen:** Sprachaufnahmen für die Anrufe, Desktop-Version mit Steam-Anbindung. Touch-Steuerung und Multiplayer gibt es nicht; die Befehls-Architektur (`game.dispatch`) ist für Multiplayer vorbereitet.

## Steuerung

Standardbelegung auf deutscher Tastatur. Ändern lässt sie sich in den Einstellungen, dort steht auch die Belegung für Controller.

| Taste | Wirkung |
|---|---|
| WASD, Maus | laufen, umsehen |
| Shift / Leertaste / C (halten) | sprinten / springen / ducken |
| Linke Maustaste (halten) | graben |
| E | interagieren, Material abladen und verkaufen |
| Q | Zweitaktion (Lore kippen, Aufzug runter) |
| R | Schubkarre und Lore greifen/loslassen |
| G | Eimer und Werkzeug aufnehmen/abstellen |
| 1–5, Mausrad / I | Inventarplatz wählen / Plätze tauschen |
| Tab | Tablet: Bauen, Aufgaben, Skills, Betrieb |
| X / T / Z | Gebautes aufheben / Gerät versetzen / letztes Bauteil zurücknehmen |
| F | Stirnlampe (gibt es im Laden) |
| M / H | Karte / Handbuch |
| V | Geologe (sobald der Skill gelernt ist) |
| P | Ich-Perspektive/Schulterkamera |
| F3 / F9 | FPS-Anzeige / Fehlerbericht |
| ESC | Menü |

**Fehlerbericht (F9 oder Knopf im Menü):** Version, Grafik, FPS, Position, Gebautes, Stromnetze, Störungen und die letzten Fehler. „Kopieren“ oder „Als Datei speichern“ und an Claude schicken.

## Lokal starten

Im Projektordner einen Webserver starten und http://localhost:8000 öffnen:

```bash
python3 -m http.server
```

Babylon.js liegt im Projekt (`lib/babylon`), es muss nichts installiert werden.

## Testmodus

Adresse mit `?dev` öffnen: https://juliandinges-ship-it.github.io/down-to-the-core/?dev

| Taste | Wirkung |
|---|---|
| F8 | +1.000.000 € und +20 Skillpunkte |
| F6 | Uhrzeit +1 Stunde |
| F7 | Unendliche Ausdauer an/aus |

Ohne `?dev` sind die Tasten wirkungslos.

## Tests

| Befehl | Was läuft |
|---|---|
| `npm test` | Alle Logik- und Simulationstests (231 Dateien, nur Node nötig) |
| `npm run langzeit` | Ein Bot spielt mehrere Spieltage |
| `npm run strategien` | Ein Bot spielt nach einem Strategie-Profil (`PROFIL=…`) |
| `python3 tests/browser/alle.py` | Oberfläche im Browser mit Babylon-Attrappe, siehe [tests/browser](tests/browser/README.md) |

Das echte Spiel mit echtem Babylon im Testbrowser: siehe [tests/echt](tests/echt/README.md).

Vor jedem Commit setzt `node tools/bump-version.mjs` die Versionsnummer. Sie ergibt sich aus der Anzahl der Commits und stimmt deshalb nur mit vollständiger Git-Historie.

## Konzeptbilder

`python3 tools/konzeptbild.py kiespresse "Beschreibung auf Englisch"` lässt ein Bild über die OpenAI-Schnittstelle zeichnen und legt es in `konzepte/` ab (nicht im Repository). Jedes Bild kostet Geld auf dem OpenAI-Konto. In der Cloud-Umgebung „down-to-the-core“ ist der Schlüssel hinterlegt, sonst kommt er aus der Variable `OPENAI_API_KEY`.

## Projektstruktur

```
index.html            Einstieg
css/style.css         Oberfläche
lib/babylon/          Babylon.js (liegt bei, kein CDN)
src/main.js           Spielschleife, Szene, Verknüpfung aller Systeme
src/version.js        Versionsnummer und Zeitpunkt (von tools/bump-version.mjs geschrieben)
src/core/             Eingabe, Audio, Rauschen, Spielstände
src/data/             Katalog (Materialien, Werkzeuge, Bauteile), Skills, Erfolge, Anrufe, Funde
src/game/             Spielzustand + Befehle, Logistik, Bahn, Strom, Maschinen
src/player/           Figur, Steuerung/Kollision, Kamera, Ich-Ansicht
src/render/           Modelle, Materialien, Licht, Effekte
src/ui/               Anzeige, Tablet, Läden, Menüs, Übersetzungen
src/world/            Generator, Voxel + Mesher, Gelände, Gebäude, Natur
assets/               Modelle, Texturen, Symbole, Klänge
docs/                 Architektur, Spielplan, Designsprache, Lizenzen, Asset-Liste
tests/                Logik-, Browser- und Langzeittests
tools/                Versionsnummer, Sprachaufnahmen, Handmodell, Konzeptbilder
```

## Lizenzen

Herkunft und Lizenz von Engine, Texturen, Modellen und Klängen: [docs/LIZENZEN.md](docs/LIZENZEN.md).
