# Lizenzen

| Ressource | Lizenz | Kommerziell | Verwendet in |
|---|---|---|---|
| Babylon.js (inkl. Materials Library) | Apache-2.0 | ja | Engine, seit 0.5.306 im Spiel (lib/babylon, Version 9.38.1, Lizenztext dabei) |
| Eigener Code, prozedurale Texturen, Modelle, Icons, Sounds | Eigentum des Projekts | ja | gesamtes Spiel |
| Poly Haven – Grass Ground (Texture) | CC0 | ja | Gelände: Gras |
| Schubkarren klein/mittel/groß (assets/models/schubkarre_*.glb) | Eigene Erstellung für das Projekt (mit ChatGPT/Blender erzeugt, keine Fremdmodelle) – **KI-generiert, bei Steam angeben** | ja | Schubkarren |
| Eimer, Leiter, Baustrahler, Requisiten (assets/models/eimer_*, bauteil_*, deko_*.glb) | Eigene Erstellung für das Projekt (mit ChatGPT/Blender erzeugt) – **KI-generiert, bei Steam angeben** | ja | Eimer, Bauteile, Deko an Haus/Laden/Ankauf, Plattformwaage |
| Löffel, Kinder- und Gartenschaufel, Schaufel, Spaten, Spitzhacken Elektrowerkzeuge und Tunnelbagger (`src/render/kleinwerkzeug.js`, `schaufel.js`, `hacke.js`, `elektro.js`, `gebraucht.js`, `fraeskopf.js`, `tunnelbagger.js`) und ihre Symbole (`assets/icons/*.webp`, aus dem Modell gerendert) | Eigene Erstellung für das Projekt (mit Claude im Code gebaut) – **KI-generiert, bei Steam angeben** | ja | Hand, Laden, Inventar, Steckbrief |
| Bilder der Bauteile im Tablet (`assets/teile/*.webp`, gerendert mit `tests/echt/teile.py`) und Hintergrund des Homescreens (`assets/tablet/abend.jpg`), Aufnahmen aus dem eigenen Spiel | Eigene Erstellung für das Projekt, aus unseren Modellen und den CC0-Texturen des Spiels – **KI-generiert, bei Steam angeben** | ja | Tablet |
| Kiespresse (`buildKiespresse` in `src/render/maschinen.js`) und ihr Symbol (`src/ui/icons.js`) | Eigene Erstellung für das Projekt (mit Claude im Code gebaut) – **KI-generiert, bei Steam angeben** | ja | Baubare Maschine, Tablet |
| Einrichtung des Ladens (`src/world/ladenmoebel.js`) | Eigene Erstellung für das Projekt (mit Claude im Code gebaut) – **KI-generiert, bei Steam angeben** | ja | Laden innen |
| Steinhaufen (`src/render/schuttform.js`, `schutt.js`) | Eigene Erstellung für das Projekt (mit Claude im Code gebaut) – **KI-generiert, bei Steam angeben**; Oberfläche aus der vorhandenen Felstextur des Geländes (`assets/terrain/rock_diff.jpg`, CC0) | ja | Haufen, Steine auf Schaufel und in der Hand |
| Poly Haven – Grass Bermuda 01 (Modell-Texturen: Diffuse, Alpha) | CC0 | ja | Gras-Büschel (assets/grass/grass_card.png, zusammengeführt, Farbe der Halme in die durchsichtigen Ränder verlängert) |
| Poly Haven – Tree Small 02 (Modell-Texturen: Blätter, Rinde) | CC0 | ja | Eigene Laubbäume (assets/trees, zugeschnitten/aufbereitet) |
| Poly Haven – Brown Mud (Texture) | CC0 | ja | Gelände: Erde |
| Poly Haven – Dirt Floor (Texture) | CC0 | ja | Gelände: Lehm, Feldwege |
| Poly Haven – Rock Face 03 (Texture) | CC0 | ja | Gelände: Fels/Feldstein |
| Poly Haven – Kloofendal 48d Partly Cloudy (HDRI, JPG-Version) | CC0 | ja | Umgebungslicht/Spiegelungen; obere Bildhälfte als sichtbarer Tageshimmel (assets/sky/sky_day.jpg, Horizont überblendet) |
| ambientCG (Materialien) | CC0 | ja | geplant |
| Quaternius – Stylized Nature MegaKit (nur noch der Farn; die übrigen 19 Modelle sind seit 0.5.309 entfernt) | CC0 | ja | Natur |
| Quaternius – Universal Base Characters (Superhero Male) | CC0 | ja | Spielfigur |
| Hände der Ich-Ansicht (assets/hands/hand.bin) | CC0 (Ableitung der Hand aus Quaternius Universal Base Characters) | ja | tools/hand/baue.py |
| Stoffe von Handschuh und Ärmel (assets/hands/*.jpg) | Eigene Erstellung (per Skript gemalt, tools/hand/stoff.py) | – | Hände |
| Quaternius – Universal Animation Library 1 + 2 (16 Animationen) | CC0 | ja | Spielfigur-Animationen |

Quelle: https://polyhaven.com (CC0, keine Namensnennung nötig). Jede künftig importierte Datei wird hier mit Quelle und Lizenz eingetragen.

## Klänge (0.5.176) – Kenney (kenney.nl), alle CC0
| Paket | Lizenz | Dateien | Ablage |
|---|---|---|---|
| Kenney – Impact Sounds | CC0 | 130 | assets/sound/impact |
| Kenney – RPG Audio | CC0 | 51 | assets/sound/rpg |
| Kenney – Interface Sounds | CC0 (WAV → OGG umgewandelt) | 100 | assets/sound/interface |
| Kenney – Digital Audio | CC0 | 62 | assets/sound/digital |
| Kenney – Sci-Fi Sounds | CC0 | 73 | assets/sound/scifi |
| Kenney – Music Jingles | CC0 | 85 | assets/sound/jingles |

Quelle: Kenney (https://www.kenney.nl), bezogen über die Godot-Kopien Boyquotes/kenney-*-for-godot und Calinou/kenney-interface-sounds auf GitHub (jeweils mit CC0-Lizenzdatei, unverändert, nur .ogg). Namensnennung nicht nötig; Kenney zu erwähnen ist freiwillig.

## Klänge, Zusatz (0.5.180) – OpenGameArt, CC0
| Quelle | Lizenz | Ablage |
|---|---|---|
| „Different steps on wood, stone, leaves, gravel and mud“ von TinyWorlds (opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud), 8 Schritt-Aufnahmen | CC0 (Lizenzangabe der Seite per Suche bestätigt) | assets/sound/oga/step_* |
| „RPG Sound Pack“ von artisticdude (opengameart.org/content/rpg-sound-pack), nur Ordner „inventory“, 18 Aufnahmen, WAV → OGG | CC0 (Lizenzangabe der Seite bestätigt) | assets/sound/oga/inv_* |
| Eigene Mischungen schuett_a/b/c aus den obigen CC0-Aufnahmen und Kenney Impact Sounds (Tempo, Filter, Überlagerung) | CC0 (Ableitungen aus CC0) | assets/sound/oga/schuett_* |

Bezogen über die Sammlung github.com/Mcamento8/open-game-sfx-index (unverändert zu den Originalen).

## Stimme von Hanne (Anrufe im Tablet) – ElevenLabs
| Quelle | Lizenz | Kommerziell | Ablage |
|---|---|---|---|
| Mit ElevenLabs erzeugt (Modell Eleven v4) am 02.01.2027, im bezahlten Starter-Abo. Stimme „Hanne (Down to the Core)“: per Voice Design aus einer Textbeschreibung erfunden, keine echte Person nachgeahmt. Texte aus `src/data/anrufe.js` – **KI-generiert, bei Steam angeben** | Nutzungsbedingungen von ElevenLabs für bezahlte Abos | ja | assets/sound/anruf/de/*.mp3 (47 Aufnahmen, alle 13 Anrufe auf Deutsch; Lautstärke angeglichen) |
| Mit ElevenLabs erzeugt (Modell Eleven v4) am 02.01.2027, im bezahlten Starter-Abo. Stimme der Spielfigur „Spieler Mann (Down to the Core)“: per Voice Design erfunden, keine echte Person nachgeahmt. Texte aus `src/data/anrufe.js` (`say`) – **KI-generiert, bei Steam angeben** | Nutzungsbedingungen von ElevenLabs für bezahlte Abos | ja | assets/sound/anruf/spieler/de/*.mp3 (41 Antworten an Hanne) |
| Porträt von Hanne (`hanne.webp`, daraus `hanne_fern.webp` und `hanne_ruf.webp`), mit ElevenLabs erzeugt (Modell gpt-image-2.5-sunburst) am 02.01.2027, im bezahlten Starter-Abo; frei erfundene Person, Vorlage für den Stil war ein eigenes Bild des Ladens – **KI-generiert, bei Steam angeben** | Nutzungsbedingungen von ElevenLabs für bezahlte Abos | ja | assets/tablet/ |

Im ElevenLabs-Konto außerdem gespeichert, aber ohne Aufnahmen: „Spieler Frau (Down to the Core)“, ebenfalls erfunden.
