# Architektur

## Technologieentscheidung

**Babylon.js** (Apache-2.0, kostenlos, kommerziell nutzbar). Gründe gegenüber Three.js:
vollständige Engine statt reiner Renderer (Kaskadenschatten, SSAO, Post-Processing, Partikel, LOD, Instancing,
Material-Plugins, glTF-Import, Audio, Physik-Anbindung) – weniger Eigenbau, mehr Qualität.

## Weg nach Steam

| System | Browser (jetzt) | Desktop/Steam (später) |
|---|---|---|
| Rendering, Welt, Spiellogik, UI | Babylon.js im Browser | unverändert in **Electron** (Chromium) |
| Babylon.js | CDN | per npm lokal eingebunden, Version fest gepinnt |
| Speichern | localStorage | Dateien im Benutzerordner + **Steam Cloud** |
| Multiplayer | – | Host-autoritativ über **Steam Networking** (P2P/Relay, kostenlos über Steam) |
| Erfolge | – | Steamworks Achievements (z. B. `steamworks.js`) |
| Performance | WebGL 2 | WebGL 2 in Electron, optional später WebGPU |

Anpassen müssen sich nur: Speicher-Adapter, Netzwerk-Transport, Steam-Anbindung, Fenster/Einstellungen.

## Schichten

```
data/catalog.js        reine Daten (Items, Skills, Rohstoffe, Planung)
world/generator.js     deterministische Welt aus Seed (Höhe, Schichten, Wege, Wasser)   ─┐ reiner JS-Code,
world/voxel.js         Dichtefeld, Graben, Raycast, Surface-Nets-Mesher                  │ läuft auch auf einem
game/game.js           Spielzustand, Befehle (dispatch), Wirtschaft, Tutorial            ─┘ Server/Host ohne Grafik
world/terrain.js …     Babylon-Darstellung (Meshes, Materialien)
player/ ui/            Eingabe, Kamera, Figur, Oberfläche
```

### Multiplayer-Vorbereitung
Jede Zustandsänderung läuft über `game.dispatch({type, …})` (dig, sell, buyTool, buyContainer, buySkill, equip, die, pickup).
Im Koop schicken Clients nur Befehle an den Host; der Host prüft (Reichweite, Geld, Härte, Kapazität), führt aus und
verteilt das Ergebnis. Geländeänderungen sind kleine Operationen `[x, y, z, Radius, Menge]`, die deterministisch
wiederholt werden können (Speichern, Nachladen, Synchronisieren). Dadurch entstehen keine doppelten Ressourcen.

### Gelände
- Diggbarer Bereich: 50 × 50 m, Höhe −27 … +5 m, Voxelgröße 1/3 m (≈ 2,2 Mio. Dichtewerte), Chunks 15×16×15.
- Außerhalb: statisches Höhenfeld 2,4 × 2,4 km (Hügel, Berge, See).
- Tiefere Regionen (bis 3.000 m) werden später als nachladbare Chunk-Schichten unter dem Grundstück ergänzt.

### Performance-Maßnahmen (umgesetzt)
Chunk-Meshing nur geänderter Bereiche · Instancing für Bäume/Felsen/Büsche · Thin Instances für Gras ·
LOD für Bäume · Grafikstufen (Maximal/Hoch/Mittel/Niedrig) · FPS-Anzeige.

## Schaufelradbagger (0.5.130)
`src/game/srad.js` (reine Logik): `planOf(typ)` baut einmal je Modell einen festen Zeitplan für eine Scheibe (Schwenk-, Fahr- und Rampenschritte, jeder mit Zellen und kg). Der Spielstand speichert nur `lay` (Scheibe), `q` (Uhr), `si` (erledigte Schritte), `goal`, Feldmitte `ox/oy/oz`, Randhöhe `ry`. `poseOf(p)` liefert daraus Stellung von Raupe, Oberwagen und Ausleger; jede zweite Scheibe ist gespiegelt. `carve(grid, d)` trägt einen Schritt im Voxelgitter ab; Einträge `{c:1,…}` in `state.digs` werden beim Laden genauso nachgespielt. `s.srPits` = verlassene Gruben. Modell und Grubenband: `src/render/srad.js` (`sync` je Bild).

## Förderbänder (0.5.134)
`src/render/belt.js`: `buildBelt` schreibt ein ganzes Bandstück direkt in wenige Netze (ein Netz je Materialfamilie, Farben als Vertexfarben). `Builder.beltJoints(p)` liefert `hubIn/hubOut` (dieses Stück trägt das Eckstück), `bendIn/bendOut` (Knickwinkel, + = rechts) und `nIn/nOut` (dort schließt ein Band an; ohne `nOut` sitzt der Motor). Wird ein Band gebaut oder entfernt, baut `refreshBelts` die Nachbarn neu. `makeBed` = Haufen, `makeRocks` = mitfahrende Brocken (Thin Instances, bis 34 m).
**Achtung Abnutzungs-Shader:** Materialien mit gleichen Defines teilen sich den kompilierten Shader samt Werten des zuerst gebauten Presets. Wer eigene Werte braucht, gibt dem Preset eine eigene `id` (siehe `wear.js`).

## Becherwerk (0.5.135)
`src/render/becher.js` nutzt den Geometrie-Sammler aus `belt.js`. `buildBecherwerk` = fester Teil (mit `ghostMat` eine vereinfachte Vorschau, weil sie beim Zielen ständig neu gebaut wird). `makeBuckets(scene, len)` = bewegter Teil: zwei Netze (aufwärts/abwärts), die sich um weniger als einen Becherabstand verschieben und zurückspringen; der Sprung liegt verdeckt in Fuß und Kopf. Dazu Füllung, Material in Trichter und Rutsche, Brocken (bis 34 m). `animateBelts` ruft `o.buckets.step(...)`.

## Schaufelradbagger: Klang, Staub, Nachtlicht (0.5.136)
`src/render/sradfx.js` (`makeSradFx().update` einmal je Bild) bedient immer nur den nächsten Bagger: drei Partikelsysteme (werden erst bei Bedarf angelegt), eine Stimme je Modell, `nightOf(day)` blendet die Lampen ein. `src/core/srad_sound.js`: `sradVoice(ac, out, big)` läuft mit jedem AudioContext, also auch offline zum Messen. Das Modell liefert über `metadata` `night/spots/lights/glows`. Es gibt keine neuen Lichtquellen: Die zwei festen Arbeitslichter (`Builder.workLights`) springen nachts auf den Bagger, Baustrahler in der Nähe (25 m) haben Vorrang. Der Boden bekommt zusätzlich bis zu drei Lampenpunkte über `lampPoints`.

`src/render/tunnelbagger.js` (Tunnelbagger, 0.5.298/299): Modell als Teilschnittmaschine, alle Bewegungen kommen aus `src/render/fraese.js` (reine Rechnung, ohne Babylon): Kriechen zwischen den Grabschritten (`lagOf`, `glide`), Bahn des Fräskopfs (`sweep`, `headAt`), Weg der Brocken (`lumpAt`), Signalleuchte (`signalOf`), Licht im Stollen (`lightsOf`). `src/render/fraesefx.js`: Staub und Krümel, nur für den nächsten Bagger, der gerade Gestein schneidet.

## Trichter, Sieb, Brecher (0.5.137)
`src/render/maschinen.js`: `buildTrichter/buildSieb/buildBrecher` = fester Teil und Vorschau, `makeMover(scene, type)` = bewegte Teile und sichtbares Material (`o.mover`, Schritt je Bild in `animateBelts`). Bänder liegen 0,5 m über den Anschlüssen, am Trichter 1,0 m; die Trichteröffnung (`HOP`) liegt deshalb knapp darunter.

## Kiespresse (0.5.370)
Logik in `src/game/logistics.js`: `PRESS` (welche Steine), `pressed(m)` (was daraus wird), `LOGI.pressRate`. Sie wandelt beim Weitergeben um (`move(…, as)`), die Masse bleibt gleich; das gilt auch, wenn sie direkt in einen Aufzug liefert. Modell in `src/render/maschinen.js`: `buildKiespresse` = fester Teil, `pressRam` = Stempel, `ramAt(t)` = ein Hub. Der Auslauf zeigt das Material aus `pressed` (letzter Wert von `mover.step`).

## Schaufelradbagger: Ketten und Fahrer (0.5.138)
Kettenglieder, Räder und Laufrollen sind Thin Instances je einer Vorlage (`drive(d)` in `srad.js`, d = gefahrene Meter; nur bis 90 m und nur wenn er sich bewegt). Der Fahrer (`src/render/fahrer.js`) ist das Spielermodell (CC0), per Vorwärtskinematik hingesetzt; er wird erst unter 60 m Entfernung geladen, ab 55 m ausgeblendet, einer je Bagger (`sradfx.js`).

## Mitfahren auf dem Schaufelradbagger (0.5.139)
`src/render/sraddeck.js`: Die Position des Spielers liegt in den Koordinaten des Oberwagens (`sup`) oder des Auslegers (`boom`); begehbar sind nur die Streifen aus `deckPlan(t)` (Maße aus `SPECS`). `boardDeck().step()` liefert je Bild Weltposition und Drehung. In `main.js` hält `srDeck` den Zustand: `ctrl.setPos` überschreibt dann die normale Bewegung, `lockE` sperrt die übrigen E-Aktionen. Absteigen sucht mit `standAt` festen Boden rund um die Maschine.

## Schattenfilter (0.5.140)
`src/render/schatten.js` hängt sich in `getCustomRenderList` der Schattenkarte: je Stufe werden nur Werfer gezeichnet, deren Hüllkugel die Fläche der Stufe berührt, kleine nur in der Nähe (`SMALL`). Die Werferliste selbst nie leeren, das baut alle Shader neu; zum Abschalten `shadowFilter.off(true)`.

## Von oben befüllen (0.5.141)
Neue `trichter` und `lager` bekommen beim Aufstellen `p.top = 1`; `ports()` liefert dann die hohe Öffnung (`HOPPER_TOP`, `LAGER_TOP`, `in.top`) und beim Silo den Ausgang in der Mitte. `targetOf` nimmt bei `in.top` nur Ausgänge an, die nicht tiefer als 0,35 m unter der Öffnung liegen. Ohne `p.top` gelten die alten Anschlüsse und Modelle (`opts.low`). `Builder.siloSnap` = Einrasten über Gleis/Band, `updateBecherTop` = passende Höhe neben einem Silo. Modelle: `src/render/maschinen2.js` (`tower`, `sorter`, `splitter`, `merger`, `furnace`), Rauch `makeSmoke`, Bedingung `melting(p)`.

## Runde Bandkurven (0.5.142)
`Builder.beltJoints` liefert `cIn`/`cOut` (Abstand vom Knick, ab dem der gerade Teil endet, bei beiden Bändern gleich) und `mIn`/`mOut` (Steigung des Nachbarn). Das später gebaute Band trägt den Bogen: `arcOf(J, end, len, h)` in `belt.js` ist die einzige Quelle für Modell, Materialbett, Steine und Kollision. Kein Bogen bei Steilband, mehr als zwei Bändern an einem Punkt, über 149° oder zu wenig Länge (`arcCut` = 0) – dann gilt die alte Ecke (`corner`). Die Logik (`ports`) kennt weiter nur den Knickpunkt.
Silo: `siloLadder`/`siloFloors` in `building.js`, Schieber `p.shut` wie beim Trichter (`hopperGate`).

## Grafikchip entlasten (0.5.143, `src/render/spar.js`)
- `skipDarkLights` ergänzt Babylons Baustein `lightFragment` um eine Abfrage: Punkt- und Spotlichter mit Intensität 0 werden übersprungen. Muss vor dem ersten Material laufen. Passt der Baustein nicht (andere Babylon-Version), bleibt er unverändert und es gibt eine Warnung.
- `TRI_GLSL(pre, gl2)`: triplanare Texturzugriffe mit festen Ableitungen (`textureGrad`). In `if`-Zweigen NIE `texture2D` ohne feste Ableitungen verwenden: Unter Windows (ANGLE/Direct3D) wird der Zweig sonst aufgelöst und immer ausgeführt.
- `drawOrder`: Bauten, Boden (`tgroup_`), Ferne (`farTerrain`), Himmel.

Barren als Baustoff (0.5.300/301): `needs: { barren: kg }` an einem Eintrag in `PLACEABLES` verlangt Barren beim Kauf (`game.needsMiss`, `game.takeNeeds`: Behälter → Paletten → Silos). Stromspeicher stehen in `BATT` (`src/game/power.js`). Nickelstahl: `NICKEL`, `p.ni` (letzte Schicht, in der der Kopf hält) in `src/game/ausbau.js`.
