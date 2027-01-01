# Benötigte Assets (zum Herunterladen und Hochladen)

Alle kostenlos und CC0. Die Dateien bitte im Chat hochladen; ich baue sie ein und trage sie in `LIZENZEN.md` ein.

## Texturen – Poly Haven (polyhaven.com → Textures)
Für **Grass Ground**, **Brown Mud** und **Rock 01** jeweils: Auflösung **2K**, Format **JPG**, Karten
**Diffuse**, **Normal (GL)**, **Rough**, **AO**.

## Himmel – Poly Haven (polyhaven.com → HDRIs)
Ein sonniger, leicht bewölkter Himmel ohne Gebäude, **2K**, Format **.hdr**.

## Modelle – Quaternius (quaternius.com)
- **Universal Animation Library** – Spielfigur mit Lauf-, Sprint-, Sprung- und Arbeitsanimationen, Format **glTF/.glb**
- **Stylized Nature MegaKit** – davon nutzt das Spiel nur den Farn (Bäume, Büsche und Felsen haben eigene Foto-Texturen), Format **glTF/.glb**

Was danach noch fehlt (Maschinen, Fahrzeuge, Förderbänder), baue ich selbst oder schlage es dir vorher vor.

## Himmel (0.5.107)
- **assets/sky/sky_day.jpg** – obere Hälfte des Poly-Haven-Fotos „Kloofendal 48d Partly Cloudy“ (CC0), Horizontband in Dunst überblendet; sichtbarer Tageshimmel mit Wolken.

## Klänge (0.5.176)
- **assets/sound/<paket>/*.ogg** – sechs Kenney-Pakete (CC0), 501 Dateien, ca. 11 MB. `assets/sound/katalog.json` listet alle. Zum Anhören: `klangprobe.html` (Abschnitt „Bibliothek“). Noch nicht im Spiel verwendet; die Auswahl, was wo gespielt wird, kommt nach dem Anhören.
- **assets/hands/** – Hand der Ich-Ansicht in zwei Haltungen (`hand.bin`, abgeleitet aus der Quaternius-Spielfigur, CC0) und selbst erzeugte Stoffe für Handschuh und Ärmel. Neu erzeugen: `cd tools/hand && python3 baue.py && python3 stoff.py`.

## Funde und Blechdose (0.5.365)
Eigene Modelle und Oberflächen, im Code erzeugt (`src/render/fundmodelle.js`, `src/render/starteimer.js`), keine fremden Dateien. Die Symbole `assets/icons/fund_*.webp` und `eimer_start.webp` sind Bilder dieser Modelle (`tests/echt/symbole_funde.py`).
