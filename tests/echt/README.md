# Tests mit dem echten Spiel

Die Tests in `tests/browser` ersetzen Babylon durch eine Attrappe. Hier läuft das echte Spiel mit echtem Babylon im Testbrowser (Software-Renderer),
die Bildschleife wird von Hand weitergeschaltet. Bildraten lassen sich damit nicht messen.

```
sh tests/echt/aufbau.sh                                  # legt /tmp/site an
python3 -m http.server 8790 --directory /tmp/site &
cd tests/echt && python3 graben.py                       # Beispiel: unter allen Geräten graben
```

- `harness.js`: `T.frame(n, ms)`, `T.tap`, `T.mouse`, `T.lookAt`, `T.walk`, `T.prompt()`, `T.hud()` (yaw 0 = +z)
- `fab.js`: `F.place`, `F.route`, `F.becher`, `F.power`, `F.box` (Hohlraum), `F.run(sek)`, `F.clear()`
- `pw.py`: `S` startet den Browser, `s.new()` ein neues Spiel, `s.js(code)`, `s.shot(name)`
- `messen.js`: `F.reset()` (leeres, ungegrabenes Grundstück), `F.campaign(p, von_unten)`, `F.gap(p)`
- Fallen: Strom reicht an der Oberfläche nur 5 m; `state.haz` nie auf `{}` setzen; Blick aufs Gerät steht nicht für Kollision.
- `neustart.py`: Weg eines Spielers (Hauptmenü mit Welt dahinter, neues Spiel, Laden, zwei Eimer kaufen, Grube am Tag); vor jedem Hochladen laufen lassen
